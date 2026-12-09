// Public API: what is not exported here stays private.
export {
  createAnswerDrafts,
  type AnswerDraftMap,
  type AnswerDrafts,
  type AnswerDraftsOptions,
} from './answerDrafts.ts'
export type { Answer } from './answers/answer.ts'
export type { Logger } from './logger.ts'
export {
  orderedCategories,
  orderedTestCategories,
  orderedTestCategoriesWithProfile,
} from './model/categories.ts'
export {
  createModel,
  type ModelOptions,
  type SimulatorModel,
} from './model/createModel.ts'
export { getNamespace } from './model/getNamespace.ts'
export { getSomme } from './model/getSomme.ts'
export { getSubcategoriesOfCategory } from './model/getSubcategoriesOfCategory.ts'
export {
  getQuestionKind,
  type QuestionKind,
} from './question/getQuestionKind.ts'
export type {
  CommitScheduler,
  MosaicChildView,
  QuestionView,
} from './question/getQuestionView.ts'
export {
  MUST_SHOW_DESCRIPTION,
  NUMBER_MOSAIC_WITHOUT_BUTTONS,
} from './questions/constants.ts'
export type { QuestionModel } from './questions/getQuestionModel.ts'
export { getQuestionsWithForgottenAtTheEnd } from './questions/getQuestionsWithForgottenAtTheEnd.ts'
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
