// Public API: what is not exported here stays private.
export { isOutOfBounds } from './bounds.ts'
export {
  orderedCategories,
  orderedTestCategories,
  orderedTestCategoriesWithProfile,
} from './categories.ts'
export { getNamespace } from './getNamespace.ts'
export { getQuestionKind, type QuestionKind } from './getQuestionKind.ts'
export { getQuestionsWithForgottenAtTheEnd } from './getQuestionsWithForgottenAtTheEnd.ts'
export { getSomme } from './getSomme.ts'
export { getSubcatsOfCategory } from './getSubcatsOfCategory.ts'
export type { Logger } from './logger.ts'
export {
  MUST_SHOW_DESCRIPTION,
  NUMBER_MOSAIC_WITHOUT_BUTTONS,
} from './questions.ts'
export {
  setNone,
  setPart,
  type QuestionState,
  type StateKind,
} from './questionState.ts'
export {
  createModel,
  createSimulator,
  type SimulationState,
  type SimulationStateUpdater,
  type Simulator,
  type SimulatorModel,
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
