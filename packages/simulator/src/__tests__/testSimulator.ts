import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import {
  createAnswerEditor,
  createModel,
  createSimulator,
  getAnswerDraftView,
  type AnswerDraft,
  type AnswerDraftView,
  type AnswerEditor,
  type CommitScheduler,
  type Logger,
  type SimulationState,
  type Simulator,
} from '../index.ts'

export const silentLogger: Logger = { debug() {}, warn() {}, error() {} }

/** Shared compiled real model; each test gets its own isolated simulation state. */
export const testModel = createModel({
  rules: rules as never,
  logger: silentLogger,
})

/** Create a simulator with isolated in-memory state on the shared real model. */
export function createTestSimulator(
  initial?: Partial<SimulationState>
): Simulator {
  return createSimulator({
    model: testModel,
    state: {
      situation: { ...(initial?.situation ?? {}) },
      foldedSteps: [...(initial?.foldedSteps ?? [])],
      status: initial?.status ?? 'not_started',
    },
    setState: () => {},
  })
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
