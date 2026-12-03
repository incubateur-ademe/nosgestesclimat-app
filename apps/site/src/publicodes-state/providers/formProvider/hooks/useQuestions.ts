import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  getMissingVariables,
  getQuestionsByCategories,
  getRelevantAnsweredQuestions,
  getRelevantQuestions,
  getRemainingQuestions,
  getRemainingQuestionsByCategories,
} from '@nosgestesclimat/simulator'
import { useMemo } from 'react'
import type { SafeEvaluate, Situation } from '../../../types'

interface Props {
  root: DottedName
  safeEvaluate: SafeEvaluate
  categories: DottedName[]
  subcategories: DottedName[]
  situation: Situation
  foldedSteps: DottedName[]
  everyQuestions: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
}

/**
 * This is were we get all the questions of the form in the correct order
 */
export default function useQuestions({
  root,
  safeEvaluate,
  categories,
  subcategories,
  situation,
  foldedSteps,
  everyQuestions,
  everyMosaicChildrenWithParent,
}: Props) {
  const missingVariables = useMemo(
    () =>
      getMissingVariables({
        root,
        safeEvaluate,
        everyQuestions,
        everyMosaicChildrenWithParent,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [safeEvaluate, root, everyQuestions, situation]
  )

  const remainingQuestions = useMemo(
    () =>
      getRemainingQuestions({
        everyQuestions,
        everyMosaicChildrenWithParent,
        foldedSteps,
        missingVariables,
        categories,
        subcategories,
      }),
    [
      everyMosaicChildrenWithParent,
      everyQuestions,
      foldedSteps,
      missingVariables,
      categories,
      subcategories,
    ]
  )

  const relevantAnsweredQuestions = useMemo(
    () => getRelevantAnsweredQuestions({ foldedSteps, everyQuestions }),
    [foldedSteps, everyQuestions]
  )

  const sortedRelevantQuestions = getRelevantQuestions({
    relevantAnsweredQuestions,
    remainingQuestions,
    categories,
    subcategories,
    missingVariables,
  })

  const questionsByCategories = useMemo(
    () => getQuestionsByCategories({ categories, sortedRelevantQuestions }),
    [sortedRelevantQuestions, categories]
  )

  const remainingQuestionsByCategories = useMemo(
    () =>
      getRemainingQuestionsByCategories({
        questionsByCategories,
        remainingQuestions,
      }),
    [questionsByCategories, remainingQuestions]
  )

  return {
    missingVariables,
    remainingQuestions,
    relevantAnsweredQuestions,
    relevantQuestions: sortedRelevantQuestions,
    questionsByCategories,
    remainingQuestionsByCategories,
  }
}
