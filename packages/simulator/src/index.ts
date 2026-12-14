// Public API: what is not exported here stays private.
export type { Answer } from './answer.ts'
export {
  orderedCategories,
  orderedTestCategories,
  orderedTestCategoriesWithProfile,
} from './categories.ts'
export {
  createAnswerDrafts,
  type AnswerDraftMap,
  type AnswerDrafts,
  type AnswerDraftsOptions,
} from './createAnswerDrafts.ts'
export {
  createModel,
  type ModelOptions,
  type SimulatorModel,
} from './createModel.ts'
export { getNamespace } from './getNamespace.ts'
export { getQuestionKind, type QuestionKind } from './getQuestionKind.ts'
export type { QuestionModel } from './getQuestionModel.ts'
export { getQuestionsWithForgottenAtTheEnd } from './getQuestionsWithForgottenAtTheEnd.ts'
export type {
  CommitScheduler,
  MosaicChildView,
  QuestionView,
} from './getQuestionView.ts'
export { getSomme } from './getSomme.ts'
export { getSubcategoriesOfCategory } from './getSubcatsOfCategory.ts'
export type { Logger } from './logger.ts'
export {
  MUST_SHOW_DESCRIPTION,
  NUMBER_MOSAIC_WITHOUT_BUTTONS,
} from './questions.ts'
export {
  createSimulator,
  type SimulationState,
  type Simulator,
  type SimulatorOptions,
} from './simulator.ts'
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
