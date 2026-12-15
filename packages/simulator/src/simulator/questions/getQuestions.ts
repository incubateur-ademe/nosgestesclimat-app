import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { memoize } from '../../memoize.ts'
import { orderedTestCategoriesWithProfile } from '../../model/categories.ts'
import type { SimulatorModel } from '../../model/createModel.ts'
import type { Situation } from '../../types.ts'
import {
  getFoldedQuestions,
  getMissingVariables,
  getQuestionsByCategories,
  getRelevantQuestions,
  getRemainingQuestions,
  getRemainingQuestionsByCategories,
} from './questionLists.ts'

interface Props {
  model: SimulatorModel
  situation: Situation
  foldedSteps: DottedName[]
}

const computeQuestions = memoize(
  (
    model: SimulatorModel,
    // Part of the memo key: evaluations read the engine's current situation.
    _situation: Situation,
    foldedSteps: DottedName[]
  ) => {
    const categories = orderedTestCategoriesWithProfile
    const missingVariables = getMissingVariables({
      root: model.root,
      safeEvaluate: model.evaluate,
      everyQuestions: model.everyQuestions,
      everyMosaicChildrenWithParent: model.everyMosaicChildrenWithParent,
    })
    const remainingQuestions = getRemainingQuestions({
      everyQuestions: model.everyQuestions,
      everyMosaicChildrenWithParent: model.everyMosaicChildrenWithParent,
      foldedSteps,
      missingVariables,
      categories,
      subcategories: model.subcategories,
    })
    const foldedQuestions = getFoldedQuestions({
      foldedSteps,
      everyQuestions: model.everyQuestions,
    })
    const relevantQuestions = getRelevantQuestions({
      foldedQuestions,
      remainingQuestions,
      categories,
      subcategories: model.subcategories,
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
)

export type QuestionModel = ReturnType<typeof computeQuestions>

/** The form's question model: what to ask, in order, and what is left. */
export function getQuestions({
  model,
  situation,
  foldedSteps,
}: Props): QuestionModel {
  return computeQuestions(model, situation, foldedSteps)
}
