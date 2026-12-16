import { describe, expect, it } from 'vitest'
import {
  CAR_KM,
  CAR_PASSENGERS,
  CAR_USER,
  MEALS,
  SURFACE,
} from '../../__tests__/questions.ts'
import {
  baseQuestions,
  createTestAnswerEditor,
  createTestFlowController,
  createTestSimulator,
  getTestAnswerDraftView,
  noopScheduler,
} from '../../__tests__/testSimulator.ts'
import {
  getFormNavigation,
  type AnswerEditor,
  type FormFlow,
  type Simulator,
} from '../../index.ts'

function navigation(
  state: { flow: FormFlow },
  simulator: Simulator,
  answerEditor: AnswerEditor
) {
  const { flow } = state
  return getFormNavigation(
    flow,
    flow.currentQuestion
      ? getTestAnswerDraftView(simulator, answerEditor, flow.currentQuestion)
      : undefined,
    answerEditor.commit
  )
}

describe('getFormNavigation', () => {
  it('computes canGoNext from fold status and live draft bounds', () => {
    const simulator = createTestSimulator({
      situation: { [CAR_USER]: "'propriétaire'" },
      foldedSteps: [CAR_USER, CAR_KM],
    })
    const answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    const state = createTestFlowController(simulator, {
      requestedQuestion: CAR_PASSENGERS,
      isDebug: true,
    })

    expect(state.flow.currentQuestion).toBe(CAR_PASSENGERS)
    expect(navigation(state, simulator, answerEditor).canGoNext).toBe(false)

    answerEditor.writeAnswer(CAR_PASSENGERS, { kind: 'number', value: 2 })
    expect(navigation(state, simulator, answerEditor).canGoNext).toBe(true)

    const answer = getTestAnswerDraftView(
      simulator,
      answerEditor,
      CAR_PASSENGERS
    )
    if (answer?.kind !== 'number') throw new Error('Expected number')
    answer.onChange(10)
    expect(navigation(state, simulator, answerEditor).canGoNext).toBe(false)

    answer.onChange(3)
    expect(navigation(state, simulator, answerEditor).canGoNext).toBe(true)
  })

  it('allows advancing from an answered forgotten question that is not folded', () => {
    const last = baseQuestions.at(-1)!
    const firstChild =
      createTestSimulator().getQuestion(MEALS).mosaicChildren[0]
    const simulator = createTestSimulator({
      situation: { [firstChild]: 2 },
      foldedSteps: baseQuestions.filter((question) => question !== MEALS),
    })
    const answerEditor = createTestAnswerEditor(simulator)
    const state = createTestFlowController(simulator, {
      requestedQuestion: last,
    })

    expect(state.flow.forgottenQuestions).toContain(MEALS)
    state.flow.goNext()
    expect(state.flow.currentQuestion).toBe(MEALS)
    expect(simulator.getQuestion(MEALS).isFolded).toBe(false)
    expect(simulator.getQuestion(MEALS).isMissing).toBe(false)
    expect(navigation(state, simulator, answerEditor).canGoNext).toBe(true)
  })

  it('commits pending drafts on goNext before advancing', () => {
    const simulator = createTestSimulator({
      foldedSteps: [SURFACE],
    })
    const answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    const state = createTestFlowController(simulator, {
      requestedQuestion: SURFACE,
    })

    const surface = getTestAnswerDraftView(simulator, answerEditor, SURFACE)
    if (surface?.kind !== 'number') throw new Error('Expected number')
    surface.onChange(75)
    expect(simulator.situation[SURFACE]).toBeUndefined()

    const next = navigation(state, simulator, answerEditor).goNext()
    expect(next.kind).toBe('question')
    expect(simulator.situation[SURFACE]).toBe(75)
    expect(answerEditor.draft).toBeUndefined()
  })

  it('relays hasPrev, hasNext, and goPrev from the form flow', () => {
    const [first, second] = baseQuestions
    const simulator = createTestSimulator({ foldedSteps: [first] })
    const answerEditor = createTestAnswerEditor(simulator)
    const state = createTestFlowController(simulator, {
      requestedQuestion: second,
    })

    const nav = navigation(state, simulator, answerEditor)
    expect(nav.hasPrev).toBe(true)
    expect(nav.hasNext).toBe(true)
    expect(nav.goPrev()).toEqual({ kind: 'question', question: first })
    expect(navigation(state, simulator, answerEditor).hasPrev).toBe(false)
  })
})
