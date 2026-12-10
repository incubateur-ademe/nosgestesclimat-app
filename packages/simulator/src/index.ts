// Public API: what is not exported here stays private.
export {
  createAnswerDrafts,
  type AnswerDraftMap,
  type AnswerDrafts,
  type AnswerDraftsOptions,
} from './drafts/createAnswerDrafts.ts'
export type {
  CommitScheduler,
  MosaicChildView,
  QuestionView,
} from './drafts/getQuestionView.ts'
export {
  createFormFlow,
  type FormFlow,
  type FormFlowOptions,
} from './flow/createFormFlow.ts'
export {
  getFormNavigation,
  type FormNavigation,
} from './flow/getFormNavigation.ts'
export type { Step } from './flow/step.ts'
export type { Logger } from './logger.ts'
export {
  orderedCategories,
  orderedTestCategories,
  orderedTestCategoriesWithProfile,
  type TestCategory,
} from './model/categories.ts'
export {
  createModel,
  type ModelOptions,
  type SimulatorModel,
} from './model/createModel.ts'
export { getNamespace } from './model/getNamespace.ts'
export { getSomme } from './model/getSomme.ts'
export { getSubcategoriesOfCategory } from './model/getSubcategoriesOfCategory.ts'
export type { Answer } from './simulator/answers/answer.ts'
export {
  createSimulator,
  type SimulationState,
  type Simulator,
  type SimulatorOptions,
} from './simulator/createSimulator.ts'
export {
  MUST_SHOW_DESCRIPTION,
  NUMBER_MOSAIC_WITHOUT_BUTTONS,
} from './simulator/questions/constants.ts'
export type { QuestionModel } from './simulator/questions/getQuestions.ts'
export {
  getQuestionKind,
  type QuestionKind,
} from './simulator/rule/getQuestionKind.ts'
export {
  COMPLETED_SIMULATION_STATUSES,
  SIMULATION_STATUSES,
  isCompletedSimulationStatus,
  isSimulationCompleted,
  type CompletedSimulationStatus,
  type SimulationStatus,
} from './simulator/status.ts'
export type {
  Engine,
  Entries,
  Metric,
  MissingVariables,
  ParsedRules,
  PublicodesValue,
  SafeEvaluate,
  Situation,
} from './types.ts'
