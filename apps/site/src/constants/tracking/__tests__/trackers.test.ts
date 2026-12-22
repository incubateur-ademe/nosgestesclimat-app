import { describe, expect, it } from 'vitest'
import {
  captureAuthCompletion,
  captureClickSubmitEmail,
  captureHousingMembersPartTimeToggle,
  captureHousingSurfaceAnswer,
} from '../trackers'

describe('captureAuthCompletion', () => {
  it('flags a first sign-up as a new user', () => {
    expect(
      captureAuthCompletion({
        mode: 'signUp',
        intent: 'save-simulation',
      })
    ).toEqual({
      eventName: 'authentication completed',
      properties: { isNewUser: true, intent: 'save-simulation' },
    })
  })

  it('flags a return visit as an existing user', () => {
    expect(
      captureAuthCompletion({
        mode: 'signIn',
        intent: 'create-account',
      })
    ).toEqual({
      eventName: 'authentication completed',
      properties: { isNewUser: false, intent: 'create-account' },
    })
  })
})

describe('captureHousingSurfaceAnswer', () => {
  it('carries the input method used to answer', () => {
    expect(
      captureHousingSurfaceAnswer({
        question: 'logement . surface',
        answer: 45,
        inputMethod: 'slider',
      })
    ).toEqual({
      eventName: 'housing surface answered',
      properties: {
        question: 'logement . surface',
        answer: 45,
        inputMethod: 'slider',
      },
    })
  })
})

describe('captureHousingMembersPartTimeToggle', () => {
  it('records the question and disclosure state', () => {
    expect(
      captureHousingMembersPartTimeToggle({
        question: 'logement . habitants',
        state: 'opened',
      })
    ).toEqual({
      eventName: 'housing members part-time toggled',
      properties: {
        question: 'logement . habitants',
        state: 'opened',
      },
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
