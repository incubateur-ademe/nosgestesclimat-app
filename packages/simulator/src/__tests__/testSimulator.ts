import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import { vi } from 'vitest'
import {
  createAnswerEditor,
  createModel,
  createSimulator,
  getAnswerDraftView,
  getFormFlow,
  MAJOR_QUESTION_NAMESPACES,
  NGC_TARGET_RULES,
  type AnswerDraft,
  type AnswerDraftView,
  type AnswerEditor,
  type CommitScheduler,
  type Logger,
  type QuestionSelection,
  type SimulationState,
  type SimulationStatus,
  type Simulator,
} from '../index.ts'

export const silentLogger: Logger = { debug() {}, warn() {}, error() {} }

/** Shared compiled real model; each test gets its own isolated simulation state. */
export const testModel = createModel({
  rules: rules as never,
  targets: NGC_TARGET_RULES,
  logger: silentLogger,
})

/** Create a simulator with isolated in-memory state on the shared real model. */
export function createTestSimulator(
  initial?: Partial<SimulationState> & {
    questionSelection?: QuestionSelection
    lockedFoldedSteps?: readonly DottedName[]
  }
): Simulator {
  return createSimulator({
    model: testModel,
    state: {
      situation: { ...(initial?.situation ?? {}) },
      foldedSteps: [...(initial?.foldedSteps ?? [])],
    },
    setState: () => {},
    questionSelection: initial?.questionSelection ?? MAJOR_QUESTION_NAMESPACES,
    lockedFoldedSteps: initial?.lockedFoldedSteps,
  })
}

export const noopScheduler: CommitScheduler = {
  schedule: () => {},
  flush: () => {},
  cancel: () => {},
}

const immediateScheduler: CommitScheduler = {
  schedule: (_delayMs, commit) => commit(),
  flush: () => {},
  cancel: () => {},
}

/** Create an answer editor with local state only for tests. */
export function createTestAnswerEditor(
  simulator: Simulator,
  {
    draft,
    scheduler = immediateScheduler,
  }: { draft?: AnswerDraft; scheduler?: CommitScheduler } = {}
): AnswerEditor {
  return createAnswerEditor({
    simulator,
    draft,
    setDraft: () => {},
    scheduler,
  })
}

/** Compose the answer draft controller and its edit view as the React hook does. */
export function getTestAnswerDraftView(
  simulator: Simulator,
  answerEditor: AnswerEditor,
  name: DottedName
): AnswerDraftView | undefined {
  return getAnswerDraftView(
    simulator.getQuestion(name),
    answerEditor.draft,
    (answer, delayMs) => answerEditor.edit(name, answer, delayMs)
  )
}

export const baseQuestions =
  createTestSimulator().getQuestions().relevantQuestions

/** Bind a form flow to controlled navigation state for tests. */
export function createTestFlowController(
  simulator: Simulator,
  initial: {
    status?: SimulationStatus
    requestedQuestion?: DottedName | null
    forgottenQuestions?: DottedName[]
    isDebug?: boolean
  } = {}
) {
  let requestedQuestion = initial.requestedQuestion ?? null
  let forgottenQuestions = initial.forgottenQuestions ?? []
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
        status: initial.status,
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
