// Public API: what is not exported here stays private.
export {
  createCommitScheduler,
  type CommitScheduler,
} from './drafts/commitScheduler.ts'
export {
  createAnswerDrafts,
  type AnswerDraft,
  type AnswerDrafts,
  type AnswerDraftsOptions,
} from './drafts/createAnswerDrafts.ts'
export {
  getAnswerDraftView,
  type AnswerDraftView,
  type MosaicChildView,
} from './drafts/getAnswerDraftView.ts'
export {
  getFormFlow,
  type FormFlow,
  type FormFlowOptions,
} from './flow/getFormFlow.ts'
export {
  getFormNavigation,
  type FormNavigation,
} from './flow/getFormNavigation.ts'
export type { Step } from './flow/step.ts'
export type { Logger } from './logger.ts'
export {
  orderedCategories,
  orderedTestCategories,
  type TestCategory,
} from './model/categories.ts'
export {
  createModel,
  type ModelOptions,
  type SimulatorModel,
} from './model/createModel.ts'
export { getNamespace } from './model/getNamespace.ts'
export type { Suggestion } from './model/getRule.ts'
export { getSomme } from './model/getSomme.ts'
export type { Answer } from './simulator/answers/answer.ts'
export {
  createSimulator,
  type SimulationState,
  type Simulator,
  type SimulatorOptions,
} from './simulator/createSimulator.ts'
export type { QuestionKind } from './simulator/questions/getQuestionKind.ts'
export {
  COMPLETED_SIMULATION_STATUSES,
  SIMULATION_STATUSES,
  isCompletedSimulationStatus,
  isSimulationCompleted,
  type CompletedSimulationStatus,
  type SimulationStatus,
} from './simulator/status.ts'
export type {
  Metric,
  MissingVariables,
  PublicodesValue,
  Situation,
} from './types.ts'
