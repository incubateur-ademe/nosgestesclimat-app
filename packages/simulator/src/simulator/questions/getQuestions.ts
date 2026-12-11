import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { TestCategory } from '../../model/categories.ts'
import type { SafeEvaluate } from '../../types.ts'
import {
  getFoldedQuestions,
  getMissingVariables,
  getQuestionsByCategories,
  getRelevantQuestions,
  getRemainingQuestions,
  getRemainingQuestionsByCategories,
} from './questionLists.ts'

interface Props {
  root: DottedName
  evaluate: SafeEvaluate
  categories: TestCategory[]
  subcategories: DottedName[]
  foldedSteps: DottedName[]
  everyQuestions: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
}

/** The form's question model: what to ask, in order, and what is left. */
export function getQuestions({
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
  const foldedQuestions = getFoldedQuestions({
    foldedSteps,
    everyQuestions,
  })
  const relevantQuestions = getRelevantQuestions({
    foldedQuestions,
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
    foldedQuestions,
    relevantQuestions,
    questionsByCategories,
    remainingQuestionsByCategories,
  }
}

export type QuestionModel = ReturnType<typeof getQuestions>
