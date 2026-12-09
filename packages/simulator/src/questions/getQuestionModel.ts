import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { SafeEvaluate } from '../types.ts'
import {
  getMissingVariables,
  getQuestionsByCategories,
  getRelevantAnsweredQuestions,
  getRelevantQuestions,
  getRemainingQuestions,
  getRemainingQuestionsByCategories,
} from './getQuestions.ts'

interface Props {
  root: DottedName
  evaluate: SafeEvaluate
  categories: DottedName[]
  subcategories: DottedName[]
  foldedSteps: DottedName[]
  everyQuestions: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
}

/** The form's question model: what to ask, in order, and what is left. */
export function getQuestionModel({
  root,
  evaluate,
  categories,
  subcategories,
  foldedSteps,
  everyQuestions,
  everyMosaicChildrenWithParent,
}: Props) {
  const missingVariables = getMissingVariables({
    root,
    safeEvaluate: evaluate,
    everyQuestions,
    everyMosaicChildrenWithParent,
  })
  const remainingQuestions = getRemainingQuestions({
    everyQuestions,
    everyMosaicChildrenWithParent,
    foldedSteps,
    missingVariables,
    categories,
    subcategories,
  })
  const relevantAnsweredQuestions = getRelevantAnsweredQuestions({
    foldedSteps,
    everyQuestions,
  })
  const relevantQuestions = getRelevantQuestions({
    relevantAnsweredQuestions,
    remainingQuestions,
    categories,
    subcategories,
    missingVariables,
  })
  const questionsByCategories = getQuestionsByCategories({
    categories,
    sortedRelevantQuestions: relevantQuestions,
  })
  const remainingQuestionsByCategories = getRemainingQuestionsByCategories({
    questionsByCategories,
    remainingQuestions,
  })
  return {
    missingVariables,
    remainingQuestions,
    relevantAnsweredQuestions,
    relevantQuestions,
    questionsByCategories,
    remainingQuestionsByCategories,
  }
}

export type QuestionModel = ReturnType<typeof getQuestionModel>
