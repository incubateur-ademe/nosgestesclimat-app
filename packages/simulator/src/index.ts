// Public API: what is not exported here stays private.
export { getRuleBounds, isOutOfBounds } from './bounds.ts'
export {
  orderedCategories,
  orderedTestCategories,
  orderedTestCategoriesWithProfile,
} from './categories.ts'
export { getNamespace } from './getNamespace.ts'
export { getQuestionKind, type QuestionKind } from './getQuestionKind.ts'
export { getQuestionModel } from './getQuestionModel.ts'
export {
  getMissingVariables,
  getQuestionsByCategories,
  getRelevantAnsweredQuestions,
  getRelevantQuestions,
  getRemainingQuestions,
  getRemainingQuestionsByCategories,
} from './getQuestions.ts'
export { getQuestionsWithForgottenAtTheEnd } from './getQuestionsWithForgottenAtTheEnd.ts'
export { getRuleProjection } from './getRuleProjection.ts'
export { getSomme } from './getSomme.ts'
export { getSubcatsOfCategory } from './getSubcatsOfCategory.ts'
export type { Logger } from './logger.ts'
export {
  MUST_ASK_QUESTIONS,
  MUST_NOT_ASK_QUESTIONS,
  MUST_SHOW_DESCRIPTION,
  NON_PRIORITY_QUESTIONS,
  NUMBER_MOSAIC_WITHOUT_BUTTONS,
  PRIORITY_QUESTIONS,
} from './questions.ts'
export {
  clearedSituation,
  hasAnswer,
  setNone,
  setPart,
  stateFromSituation,
  stateToSituation,
  type MosaicKind,
  type QuestionState,
  type StateKind,
} from './questionState.ts'
export { createSimulator, type Simulator } from './simulator.ts'
export { CARBONE } from './types.ts'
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
export {
  answerQuestions,
  clearAnswer,
  commitAnswers,
  commitState,
  commitSuggestion,
  dismissNotification,
  foldQuestions,
  type SimulationUpdate,
} from './writeAnswers.ts'
