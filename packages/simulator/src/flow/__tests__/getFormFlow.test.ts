import { describe, expect, it, vi } from 'vitest'
import {
  CAR_NOTIF_NEVER,
  CAR_USER,
  HOT_DRINKS,
} from '../../__tests__/questions.ts'
import {
  baseQuestions,
  createTestFlowController,
  createTestSimulator,
} from '../../__tests__/testSimulator.ts'
import {
  getFormFlow,
  getNamespace,
  orderedTestCategories,
} from '../../index.ts'

describe('getFormFlow', () => {
  it('resolves the initial step and updates position as the user navigates', () => {
    const [first, second, third] = baseQuestions
    const simulator = createTestSimulator({ foldedSteps: [first] })
    const state = createTestFlowController(simulator, {
      requestedQuestion: third,
    })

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
    const state = createTestFlowController(simulator)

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
    const nextState = createTestFlowController(nextSimulator, {
      requestedQuestion: CAR_USER,
    })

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
    const prevState = createTestFlowController(prevSimulator, {
      requestedQuestion: CAR_USER,
    })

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
    const state = createTestFlowController(simulator)

    expect(state.flow.skip()).toEqual({ kind: 'question', question: second })
    expect(simulator.foldedSteps).toContain(first)
    expect(state.flow.currentQuestion).toBe(second)

    const last = baseQuestions.at(-1)!
    const endSimulator = createTestSimulator({
      foldedSteps: baseQuestions.slice(0, -1),
    })
    const endState = createTestFlowController(endSimulator, {
      requestedQuestion: last,
    })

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
    const state = createTestFlowController(simulator, {
      requestedQuestion: last,
    })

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
    const state = createTestFlowController(simulator)

    expect(state.flow.goTo(third)).toEqual({
      kind: 'question',
      question: second,
    })
    expect(state.flow.goTo(first)).toEqual({
      kind: 'question',
      question: first,
    })

    const debugState = createTestFlowController(simulator, { isDebug: true })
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
    const state = createTestFlowController(simulator, {
      requestedQuestion: first,
    })

    expect(simulator.getQuestion(first).isMissing).toBe(true)
    expect(simulator.getQuestion(first).isFolded).toBe(true)
    expect(state.flow.goNext()).toEqual({ kind: 'question', question: second })
    expect(simulator.foldedSteps).toBe(initialFoldedSteps)
    expect(simulator.getQuestions()).toBe(initialQuestions)
  })

  it('resumes an older simulation with minor answers on the first unanswered major question', () => {
    const [first, second] = baseQuestions
    const simulator = createTestSimulator({
      foldedSteps: [first, HOT_DRINKS],
    })
    const state = createTestFlowController(simulator, {
      requestedQuestion: HOT_DRINKS,
    })

    expect(state.flow.currentQuestion).toBe(second)
    expect(state.flow.foldedQuestions).toEqual([first])
  })

  it('derives lifecycle status live on completion without retrograding a completed simulation', () => {
    const last = baseQuestions.at(-1)!
    const simulator = createTestSimulator()
    const state = createTestFlowController(simulator)

    expect(state.flow.status).toBe('not_started')

    simulator.foldQuestions(baseQuestions.slice(0, -1))
    expect(state.flow.status).toBe('answering_major_questions')

    const endFlow = createTestFlowController(simulator, {
      requestedQuestion: last,
    }).flow
    expect(endFlow.goNext()).toEqual({ kind: 'end' })
    expect(endFlow.status).toBe('major_questions_result_seen')

    const reopened = createTestFlowController(createTestSimulator(), {
      status: 'major_questions_result_seen',
    })
    expect(reopened.flow.status).toBe('major_questions_result_seen')
  })

  it('runs minor questions from 0% to 100%, blocks going back into excluded steps, and derives full_result_seen on completion', () => {
    const minorSimulator = createTestSimulator({
      foldedSteps: [...baseQuestions],
      questionSelection: {
        namespaces: orderedTestCategories,
        exclude: [...baseQuestions],
      },
    })
    const state = createTestFlowController(minorSimulator, {
      status: 'answering_minor_questions',
    })

    const minorQuestions = state.flow.relevantQuestions
    expect(minorQuestions.length).toBeGreaterThan(1)
    expect(state.flow.foldedQuestions).toEqual([])
    expect(state.flow.progression).toBe(0)
    expect(state.flow.hasPrev).toBe(false)
    expect(state.flow.goPrev()).toBeNull()
    expect(state.flow.status).toBe('answering_minor_questions')

    expect(state.flow.goTo(baseQuestions[0])).toEqual({
      kind: 'question',
      question: minorQuestions[0],
    })

    const nextStep = state.flow.goNext()
    expect(nextStep).toEqual({ kind: 'question', question: minorQuestions[1] })
    expect(state.flow.progression).toBeCloseTo(1 / minorQuestions.length)
    expect(state.flow.hasPrev).toBe(true)
    expect(state.flow.status).toBe('answering_minor_questions')

    const lastMinor = minorQuestions.at(-1)!
    minorSimulator.foldQuestions(minorQuestions.slice(0, -1))
    const endState = createTestFlowController(minorSimulator, {
      status: 'answering_minor_questions',
      requestedQuestion: lastMinor,
    })
    expect(endState.flow.hasNext).toBe(false)
    expect(endState.flow.status).toBe('answering_minor_questions')
    expect(endState.flow.goNext()).toEqual({ kind: 'end' })
    expect(endState.flow.status).toBe('full_result_seen')
  })

  it('asks an unexcluded major question added after phase 1 and keeps it navigable via goPrev once folded', () => {
    const addedMajor = baseQuestions[0]
    const lockedSteps = baseQuestions.slice(1)
    const simulator = createTestSimulator({
      foldedSteps: [...lockedSteps],
      questionSelection: {
        namespaces: orderedTestCategories,
        exclude: [...lockedSteps],
      },
    })
    const state = createTestFlowController(simulator, {
      status: 'answering_minor_questions',
    })

    expect(state.flow.remainingQuestions).toContain(addedMajor)
    const first = state.flow.currentQuestion!
    expect(state.flow.goNext().kind).toBe('question')
    expect(state.flow.goPrev()).toEqual({ kind: 'question', question: first })
  })
})
