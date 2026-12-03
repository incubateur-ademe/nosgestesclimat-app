import { describe, expect, it } from 'vitest'
import { captureAuthCompletion, captureClickSubmitEmail } from '../trackers'

describe('captureAuthCompletion', () => {
  it('names a first sign-up as an account creation', () => {
    expect(
      captureAuthCompletion({
        mode: 'signUp',
        from: 'results',
        intent: 'save-simulation',
      })
    ).toEqual({
      eventName: 'account creation',
      properties: { from: 'results', intent: 'save-simulation' },
    })
  })

  it('names a return visit as a login', () => {
    expect(
      captureAuthCompletion({
        mode: 'signIn',
        from: 'navigation',
        intent: 'create-account',
      })
    ).toEqual({
      eventName: 'login',
      properties: { from: 'navigation', intent: 'create-account' },
    })
  })
})

describe('captureClickSubmitEmail', () => {
  it('carries the entry point and the intent with the mode', () => {
    expect(
      captureClickSubmitEmail({
        mode: 'signUp',
        from: 'action-plan',
        intent: 'save-action-plan',
      })
    ).toEqual({
      eventName: 'click submit email',
      properties: {
        mode: 'signUp',
        from: 'action-plan',
        intent: 'save-action-plan',
      },
    })
  })
})
