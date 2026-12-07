import { beforeEach, describe, expect, it, vi } from 'vitest'

const posthogMock = vi.hoisted(() => ({
  register_for_session: vi.fn(),
  setPersonPropertiesForFlags: vi.fn(),
}))

vi.mock('posthog-js', () => ({ default: posthogMock }))

describe('posthogSessionProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // The registry is module-level state, so re-import the module for a clean slate
    vi.resetModules()
  })

  it('forwards the properties to the SDK session persistence', async () => {
    const { registerSessionProperties } =
      await import('../posthogSessionProperties')

    registerSessionProperties({ locale: 'fr' })

    expect(posthogMock.register_for_session).toHaveBeenCalledWith({
      locale: 'fr',
    })
  })

  it('exposes the locale as the survey language person property', async () => {
    const { registerSessionProperties } =
      await import('../posthogSessionProperties')

    registerSessionProperties({ locale: 'en' })

    expect(posthogMock.setPersonPropertiesForFlags).toHaveBeenCalledWith(
      { $set: { language: 'en' } },
      false
    )
  })

  it('does not set a survey language without a locale', async () => {
    const { registerSessionProperties } =
      await import('../posthogSessionProperties')

    registerSessionProperties({ organisation: 'orga', poll: 'poll' })

    expect(posthogMock.setPersonPropertiesForFlags).not.toHaveBeenCalled()
  })

  it('replays every property registered so far, merged', async () => {
    const { registerSessionProperties, reapplySessionProperties } =
      await import('../posthogSessionProperties')

    // ClientTrackers then PollTracker, as mounted by the layout + campaign page
    registerSessionProperties({ locale: 'fr' })
    registerSessionProperties({ organisation: 'orga', poll: 'poll' })
    posthogMock.register_for_session.mockClear()
    posthogMock.setPersonPropertiesForFlags.mockClear()

    reapplySessionProperties()

    expect(posthogMock.register_for_session).toHaveBeenCalledTimes(1)
    expect(posthogMock.register_for_session).toHaveBeenCalledWith({
      locale: 'fr',
      organisation: 'orga',
      poll: 'poll',
    })
    expect(posthogMock.setPersonPropertiesForFlags).toHaveBeenCalledTimes(1)
    expect(posthogMock.setPersonPropertiesForFlags).toHaveBeenCalledWith(
      { $set: { language: 'fr' } },
      false
    )
  })

  it('lets the last registration win for a given property', async () => {
    const { registerSessionProperties, reapplySessionProperties } =
      await import('../posthogSessionProperties')

    registerSessionProperties({ locale: 'fr', region: 'FR' })
    registerSessionProperties({ locale: 'en' })
    posthogMock.register_for_session.mockClear()
    posthogMock.setPersonPropertiesForFlags.mockClear()

    reapplySessionProperties()

    expect(posthogMock.register_for_session).toHaveBeenCalledWith({
      locale: 'en',
      region: 'FR',
    })
    expect(posthogMock.setPersonPropertiesForFlags).toHaveBeenCalledTimes(1)
    expect(posthogMock.setPersonPropertiesForFlags).toHaveBeenCalledWith(
      { $set: { language: 'en' } },
      false
    )
  })

  it('does nothing when no property was ever registered', async () => {
    const { reapplySessionProperties } =
      await import('../posthogSessionProperties')

    reapplySessionProperties()

    expect(posthogMock.register_for_session).not.toHaveBeenCalled()
    expect(posthogMock.setPersonPropertiesForFlags).not.toHaveBeenCalled()
  })
})
