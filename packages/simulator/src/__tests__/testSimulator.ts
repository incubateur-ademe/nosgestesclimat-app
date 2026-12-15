import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import {
  createAnswerDrafts,
  createModel,
  createSimulator,
  type AnswerDraftMap,
  type AnswerDrafts,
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

/** Create an answer-drafts controller with local state only for tests. */
export function createTestAnswerDrafts(
  simulator: Simulator,
  {
    drafts = {},
    scheduler,
  }: { drafts?: AnswerDraftMap; scheduler?: CommitScheduler } = {}
): AnswerDrafts {
  return createAnswerDrafts({
    simulator,
    drafts,
    setDrafts: () => {},
    scheduler,
  })
}
