import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it, vi } from 'vitest'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'
import { createFormFlow, getNamespace } from '../../index.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_NOTIF_NEVER =
  'transport . voiture . notif non utilisateur' satisfies DottedName

const baseQuestions = createTestSimulator().getQuestions().relevantQuestions

describe('createFormFlow', () => {
  it('resolves the initial step and updates position as the user navigates', () => {
    const [first, second, third] = baseQuestions
    const simulator = createTestSimulator({ foldedSteps: [first] })
    const flow = createFormFlow({
      simulator,
      requestedQuestion: third,
    })

    expect(flow.step).toEqual({ kind: 'question', question: second })
    expect(flow.currentQuestion).toBe(second)
    expect(flow.currentCategory).toBe(getNamespace(second))
    expect(flow.progression).toBeCloseTo(1 / baseQuestions.length)
    expect(flow.hasPrev).toBe(true)
    expect(flow.hasNext).toBe(true)
    expect(flow.relevantQuestions).toBe(flow.relevantQuestions)

    expect(flow.goPrev()).toEqual({ kind: 'question', question: first })
    expect(flow.currentQuestion).toBe(first)
    expect(flow.progression).toBe(0)
    expect(flow.hasPrev).toBe(false)
    expect(flow.goPrev()).toBeNull()
  })

  it('folds missing questions on goNext and advances', () => {
    const simulator = createTestSimulator()
    const flow = createFormFlow({ simulator })

    expect(flow.currentQuestion).toBe(baseQuestions[0])
    expect(flow.goNext()).toEqual({
      kind: 'question',
      question: baseQuestions[1],
    })
    expect(flow.foldedQuestions).toContain(baseQuestions[0])
    expect(flow.currentQuestion).toBe(baseQuestions[1])
  })

  it('dismisses the last active notification on goNext and goPrev', () => {
    const carIndex = baseQuestions.indexOf(CAR_USER)
    expect(carIndex).toBeGreaterThan(0)

    const nextSimulator = createTestSimulator({
      foldedSteps: baseQuestions.slice(0, carIndex),
    })
    const nextFlow = createFormFlow({
      simulator: nextSimulator,
      requestedQuestion: CAR_USER,
    })

    nextSimulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })
    expect(nextSimulator.getRule(CAR_USER).activeNotifications).toContain(
      CAR_NOTIF_NEVER
    )

    nextFlow.goNext()
    expect(nextSimulator.getRule(CAR_USER).activeNotifications).not.toContain(
      CAR_NOTIF_NEVER
    )
    expect(nextSimulator.situation[CAR_NOTIF_NEVER]).toBe(0)

    const prevSimulator = createTestSimulator({
      foldedSteps: baseQuestions.slice(0, carIndex),
    })
    const prevFlow = createFormFlow({
      simulator: prevSimulator,
      requestedQuestion: CAR_USER,
    })

    prevSimulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })
    expect(prevFlow.goPrev()).toEqual({
      kind: 'question',
      question: baseQuestions[carIndex - 1],
    })
    expect(prevSimulator.getRule(CAR_USER).activeNotifications).not.toContain(
      CAR_NOTIF_NEVER
    )
    expect(prevSimulator.situation[CAR_NOTIF_NEVER]).toBe(0)
  })

  it('folds and advances on skip, staying on the last question when skip reaches end', () => {
    const [first, second] = baseQuestions
    const simulator = createTestSimulator()
    const flow = createFormFlow({ simulator })

    expect(flow.skip()).toEqual({ kind: 'question', question: second })
    expect(simulator.foldedSteps).toContain(first)
    expect(flow.currentQuestion).toBe(second)

    const last = baseQuestions.at(-1)!
    const endSimulator = createTestSimulator({
      foldedSteps: baseQuestions.slice(0, -1),
    })
    const endFlow = createFormFlow({ simulator: endSimulator })

    expect(endFlow.currentQuestion).toBe(last)
    expect(endFlow.hasNext).toBe(false)
    expect(endFlow.skip()).toEqual({ kind: 'end' })
    expect(endSimulator.foldedSteps).toContain(last)
    expect(endFlow.currentQuestion).toBe(last)
  })

  it('persists newly detected forgotten questions on navigation and visits them before end', () => {
    const first = baseQuestions[0]
    const last = baseQuestions.at(-1)!
    const setForgottenQuestions = vi.fn()
    const simulator = createTestSimulator({
      foldedSteps: baseQuestions.filter((question) => question !== first),
    })
    const flow = createFormFlow({
      simulator,
      requestedQuestion: last,
      setForgottenQuestions,
    })

    expect(flow.currentQuestion).toBe(last)
    expect(flow.forgottenQuestions).toEqual([first])
    expect(flow.hasNext).toBe(true)

    expect(flow.goNext()).toEqual({ kind: 'question', question: first })
    expect(setForgottenQuestions).toHaveBeenCalledWith([first])
    expect(flow.currentQuestion).toBe(first)
    expect(flow.hasNext).toBe(false)
    expect(flow.goNext()).toEqual({ kind: 'end' })
  })

  it('enforces the URL guard on goTo unless isDebug is enabled', () => {
    const [first, second, third] = baseQuestions
    const simulator = createTestSimulator({ foldedSteps: [first] })
    const flow = createFormFlow({ simulator })

    expect(flow.goTo(third)).toEqual({ kind: 'question', question: second })
    expect(flow.goTo(first)).toEqual({ kind: 'question', question: first })

    const debugFlow = createFormFlow({ simulator, isDebug: true })
    expect(debugFlow.goTo(third)).toEqual({ kind: 'question', question: third })
  })

  it('keeps goNext idempotent on repeated calls when requestedQuestion is controlled', () => {
    const [first, second] = baseQuestions
    const setRequestedQuestion = vi.fn()
    const simulator = createTestSimulator()
    const flow = createFormFlow({
      simulator,
      requestedQuestion: null,
      setRequestedQuestion,
    })

    expect(flow.goNext()).toEqual({ kind: 'question', question: second })
    expect(flow.goNext()).toEqual({ kind: 'question', question: second })
    expect(simulator.foldedSteps).toEqual([first])
    expect(simulator.foldedSteps).not.toContain(second)
    expect(setRequestedQuestion).toHaveBeenNthCalledWith(1, second)
    expect(setRequestedQuestion).toHaveBeenNthCalledWith(2, second)

    const penultimate = baseQuestions.at(-2)!
    const last = baseQuestions.at(-1)!
    const setPenultimate = vi.fn()
    const endSimulator = createTestSimulator({
      foldedSteps: baseQuestions.slice(0, -1),
    })
    const endFlow = createFormFlow({
      simulator: endSimulator,
      requestedQuestion: penultimate,
      setRequestedQuestion: setPenultimate,
    })

    expect(endFlow.goNext()).toEqual({ kind: 'question', question: last })
    expect(endFlow.goNext()).toEqual({ kind: 'question', question: last })
    expect(endSimulator.foldedSteps).not.toContain(last)
  })

  it('does not re-fold an already-folded missing question on goNext', () => {
    const [first, second] = baseQuestions
    const simulator = createTestSimulator({ foldedSteps: [first] })
    const initialFoldedSteps = simulator.foldedSteps
    const initialQuestions = simulator.getQuestions()
    const flow = createFormFlow({
      simulator,
      requestedQuestion: first,
    })

    expect(simulator.getRule(first).isMissing).toBe(true)
    expect(simulator.getRule(first).isFolded).toBe(true)
    expect(flow.goNext()).toEqual({ kind: 'question', question: second })
    expect(simulator.foldedSteps).toBe(initialFoldedSteps)
    expect(simulator.getQuestions()).toBe(initialQuestions)
  })
})
