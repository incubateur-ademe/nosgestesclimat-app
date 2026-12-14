import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it, vi } from 'vitest'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'
import { getFormFlow, getNamespace, type Simulator } from '../../index.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_NOTIF_NEVER =
  'transport . voiture . notif non utilisateur' satisfies DottedName

const baseQuestions = createTestSimulator().getQuestions().relevantQuestions

function bindFlow(
  simulator: Simulator,
  initial: {
    requestedQuestion?: DottedName | null
    forgottenQuestions?: DottedName[]
    isDebug?: boolean
  } = {}
) {
  let requestedQuestion: DottedName | null = initial.requestedQuestion ?? null
  let forgottenQuestions: DottedName[] = initial.forgottenQuestions ?? []
  const setRequestedQuestion = vi.fn((question: DottedName) => {
    requestedQuestion = question
  })
  const setForgottenQuestions = vi.fn((questions: DottedName[]) => {
    forgottenQuestions = questions
  })

  return {
    get flow() {
      return getFormFlow({
        simulator,
        requestedQuestion,
        setRequestedQuestion,
        forgottenQuestions,
        setForgottenQuestions,
        isDebug: initial.isDebug,
      })
    },
    setRequestedQuestion,
    setForgottenQuestions,
  }
}

describe('getFormFlow', () => {
  it('resolves the initial step and updates position as the user navigates', () => {
    const [first, second, third] = baseQuestions
    const simulator = createTestSimulator({ foldedSteps: [first] })
    const state = bindFlow(simulator, { requestedQuestion: third })

    expect(state.flow.step).toEqual({ kind: 'question', question: second })
    expect(state.flow.currentQuestion).toBe(second)
    expect(state.flow.currentCategory).toBe(getNamespace(second))
    expect(state.flow.progression).toBeCloseTo(1 / baseQuestions.length)
    expect(state.flow.hasPrev).toBe(true)
    expect(state.flow.hasNext).toBe(true)

    expect(state.flow.goPrev()).toEqual({ kind: 'question', question: first })
    expect(state.flow.currentQuestion).toBe(first)
    expect(state.flow.progression).toBe(0)
    expect(state.flow.hasPrev).toBe(false)
    expect(state.flow.goPrev()).toBeNull()
  })

  it('folds missing questions on goNext and advances', () => {
    const simulator = createTestSimulator()
    const state = bindFlow(simulator)

    expect(state.flow.currentQuestion).toBe(baseQuestions[0])
    expect(state.flow.goNext()).toEqual({
      kind: 'question',
      question: baseQuestions[1],
    })
    expect(state.flow.foldedQuestions).toContain(baseQuestions[0])
    expect(state.flow.currentQuestion).toBe(baseQuestions[1])
  })

  it('dismisses the last active notification on goNext and goPrev', () => {
    const carIndex = baseQuestions.indexOf(CAR_USER)
    expect(carIndex).toBeGreaterThan(0)

    const nextSimulator = createTestSimulator({
      foldedSteps: baseQuestions.slice(0, carIndex),
    })
    const nextState = bindFlow(nextSimulator, { requestedQuestion: CAR_USER })

    nextSimulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })
    expect(nextSimulator.getQuestion(CAR_USER).activeNotifications).toContain(
      CAR_NOTIF_NEVER
    )

    nextState.flow.goNext()
    expect(
      nextSimulator.getQuestion(CAR_USER).activeNotifications
    ).not.toContain(CAR_NOTIF_NEVER)
    expect(nextSimulator.situation[CAR_NOTIF_NEVER]).toBe(0)

    const prevSimulator = createTestSimulator({
      foldedSteps: baseQuestions.slice(0, carIndex),
    })
    const prevState = bindFlow(prevSimulator, { requestedQuestion: CAR_USER })

    prevSimulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })
    expect(prevState.flow.goPrev()).toEqual({
      kind: 'question',
      question: baseQuestions[carIndex - 1],
    })
    expect(
      prevSimulator.getQuestion(CAR_USER).activeNotifications
    ).not.toContain(CAR_NOTIF_NEVER)
    expect(prevSimulator.situation[CAR_NOTIF_NEVER]).toBe(0)
  })

  it('folds and advances on skip, staying on the last question when skip reaches end', () => {
    const [first, second] = baseQuestions
    const simulator = createTestSimulator()
    const state = bindFlow(simulator)

    expect(state.flow.skip()).toEqual({ kind: 'question', question: second })
    expect(simulator.foldedSteps).toContain(first)
    expect(state.flow.currentQuestion).toBe(second)

    const last = baseQuestions.at(-1)!
    const endSimulator = createTestSimulator({
      foldedSteps: baseQuestions.slice(0, -1),
    })
    const endState = bindFlow(endSimulator, { requestedQuestion: last })

    expect(endState.flow.currentQuestion).toBe(last)
    expect(endState.flow.hasNext).toBe(false)
    expect(endState.flow.skip()).toEqual({ kind: 'end' })
    expect(endSimulator.foldedSteps).toContain(last)
    expect(endState.flow.currentQuestion).toBe(last)
  })

  it('persists newly detected forgotten questions on navigation and visits them before end', () => {
    const first = baseQuestions[0]
    const last = baseQuestions.at(-1)!
    const simulator = createTestSimulator({
      foldedSteps: baseQuestions.filter((question) => question !== first),
    })
    const state = bindFlow(simulator, { requestedQuestion: last })

    expect(state.flow.currentQuestion).toBe(last)
    expect(state.flow.forgottenQuestions).toEqual([first])
    expect(state.flow.hasNext).toBe(true)

    expect(state.flow.goNext()).toEqual({ kind: 'question', question: first })
    expect(state.setForgottenQuestions).toHaveBeenCalledWith([first])
    expect(state.flow.currentQuestion).toBe(first)
    expect(state.flow.hasNext).toBe(false)
    expect(state.flow.goNext()).toEqual({ kind: 'end' })
  })

  it('rejects jumping to an unreachable question on goTo unless isDebug is enabled', () => {
    const [first, second, third] = baseQuestions
    const simulator = createTestSimulator({ foldedSteps: [first] })
    const state = bindFlow(simulator)

    expect(state.flow.goTo(third)).toEqual({
      kind: 'question',
      question: second,
    })
    expect(state.flow.goTo(first)).toEqual({
      kind: 'question',
      question: first,
    })

    const debugState = bindFlow(simulator, { isDebug: true })
    expect(debugState.flow.goTo(third)).toEqual({
      kind: 'question',
      question: third,
    })
  })

  it('keeps goNext idempotent on repeated calls against the same flow snapshot', () => {
    const [first, second] = baseQuestions
    const setRequestedQuestion = vi.fn()
    const simulator = createTestSimulator()
    const flow = getFormFlow({
      simulator,
      requestedQuestion: null,
      setRequestedQuestion,
      forgottenQuestions: [],
      setForgottenQuestions: vi.fn(),
    })

    expect(flow.goNext()).toEqual({ kind: 'question', question: second })
    expect(flow.goNext()).toEqual({ kind: 'question', question: second })
    expect(simulator.foldedSteps).toEqual([first])
    expect(simulator.foldedSteps).not.toContain(second)
    expect(setRequestedQuestion).toHaveBeenNthCalledWith(1, second)
    expect(setRequestedQuestion).toHaveBeenNthCalledWith(2, second)

    const penultimate = baseQuestions.at(-2)!
    const last = baseQuestions.at(-1)!
    const endSimulator = createTestSimulator({
      foldedSteps: baseQuestions.slice(0, -1),
    })
    const endFlow = getFormFlow({
      simulator: endSimulator,
      requestedQuestion: penultimate,
      setRequestedQuestion: vi.fn(),
      forgottenQuestions: [],
      setForgottenQuestions: vi.fn(),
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
    const state = bindFlow(simulator, { requestedQuestion: first })

    expect(simulator.getQuestion(first).isMissing).toBe(true)
    expect(simulator.getQuestion(first).isFolded).toBe(true)
    expect(state.flow.goNext()).toEqual({ kind: 'question', question: second })
    expect(simulator.foldedSteps).toBe(initialFoldedSteps)
    expect(simulator.getQuestions()).toBe(initialQuestions)
  })
})
