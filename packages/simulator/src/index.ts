// Public API: what is not exported here stays private.
export type { Answer, AnswerKind } from './answer.ts'
export { getRuleBounds, isOutOfBounds } from './bounds.ts'
export {
  orderedCategories,
  orderedTestCategories,
  orderedTestCategoriesWithProfile,
} from './categories.ts'
export { getChoices } from './getChoices.ts'
export { getDisplayValue } from './getDisplayValue.ts'
export { getExtendedFoldedSteps } from './getExtendedFoldedSteps.ts'
export { getIsMissing } from './getIsMissing.ts'
export { getNamespace } from './getNamespace.ts'
export { getNotifications } from './getNotifications.ts'
export { getQuestionKind, type QuestionKind } from './getQuestionKind.ts'
export {
  getMissingVariables,
  getQuestionsByCategories,
  getRelevantAnsweredQuestions,
  getRelevantQuestions,
  getRemainingQuestions,
  getRemainingQuestionsByCategories,
} from './getQuestions.ts'
export { getQuestionsOfMosaic } from './getQuestionsOfMosaic.ts'
export { getQuestionsWithForgottenAtTheEnd } from './getQuestionsWithForgottenAtTheEnd.ts'
export { getRuleContent } from './getRuleContent.ts'
export { getRules } from './getRules.ts'
export { getSomme } from './getSomme.ts'
export { getSortedQuestionsList } from './getSortedQuestionsList.ts'
export { getSubcategories } from './getSubcategories.ts'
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
export { safeEvaluate } from './safeEvaluate.ts'
export { safeGetRule } from './safeGetRule.ts'
export { CARBONE, createSimulator, type Simulator } from './simulator.ts'
export { suggestionAnswer } from './suggestionAnswer.ts'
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
  dismissNotification,
  foldQuestions,
  type SimulationUpdate,
  type WriteContext,
} from './writeAnswers.ts'
