import { describe, expect, it } from 'vitest'
import { captureAuthCompletion, captureClickSubmitEmail } from '../trackers'

describe('captureAuthCompletion', () => {
  it('names a first sign-up as an account creation', () => {
    expect(
      captureAuthCompletion({
        mode: 'signUp',
        intent: 'save-simulation',
      })
    ).toEqual({
      eventName: 'account creation',
      properties: { intent: 'save-simulation' },
    })
  })

  it('names a return visit as a login', () => {
    expect(
      captureAuthCompletion({
        mode: 'signIn',
        intent: 'create-account',
      })
    ).toEqual({
      eventName: 'login',
      properties: { intent: 'create-account' },
    })
  })
})

describe('captureClickSubmitEmail', () => {
  it('carries the intent with the mode', () => {
    expect(
      captureClickSubmitEmail({
        mode: 'signUp',
        intent: 'save-action-plan',
      })
    ).toEqual({
      eventName: 'click submit email',
      properties: {
        mode: 'signUp',
        intent: 'save-action-plan',
      },
    })
  })
})
