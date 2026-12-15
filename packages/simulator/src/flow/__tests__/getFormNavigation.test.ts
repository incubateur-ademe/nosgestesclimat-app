import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  createTestAnswerEditor,
  createTestSimulator,
  getTestAnswerDraftView,
} from '../../__tests__/testSimulator.ts'
import {
  getFormFlow,
  getFormNavigation,
  type AnswerEditor,
  type CommitScheduler,
  type Simulator,
} from '../../index.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const CAR_PASSENGERS = 'transport . voiture . voyageurs' satisfies DottedName
const MEALS =
  'alimentation . déjeuner et dîner . par semaine' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName

const noopScheduler: CommitScheduler = {
  schedule() {},
  flush() {},
  cancel() {},
}

const baseQuestions = createTestSimulator().getQuestions().relevantQuestions

function navigation(
  state: { flow: ReturnType<typeof getFormFlow> },
  simulator: Simulator,
  answerEditor: AnswerEditor
) {
  return getFormNavigation(
    state.flow,
    state.flow.currentQuestion
      ? getTestAnswerDraftView(
          simulator,
          answerEditor,
          state.flow.currentQuestion
        )
      : undefined,
    answerEditor.commit
  )
}

function bindFlow(
  simulator: Simulator,
  initial: {
    requestedQuestion?: DottedName | null
    isDebug?: boolean
  } = {}
) {
  let requestedQuestion: DottedName | null = initial.requestedQuestion ?? null
  let forgottenQuestions: DottedName[] = []
  return {
    get flow() {
      return getFormFlow({
        simulator,
        requestedQuestion,
        setRequestedQuestion: (question) => {
          requestedQuestion = question
        },
        forgottenQuestions,
        setForgottenQuestions: (questions) => {
          forgottenQuestions = questions
        },
        isDebug: initial.isDebug,
      })
    },
  }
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
    const state = bindFlow(simulator, {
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
    const state = bindFlow(simulator, { requestedQuestion: last })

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
    const state = bindFlow(simulator, { requestedQuestion: SURFACE })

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
    const state = bindFlow(simulator, { requestedQuestion: second })

    const nav = navigation(state, simulator, answerEditor)
    expect(nav.hasPrev).toBe(true)
    expect(nav.hasNext).toBe(true)
    expect(nav.goPrev()).toEqual({ kind: 'question', question: first })
    expect(navigation(state, simulator, answerEditor).hasPrev).toBe(false)
  })
})
