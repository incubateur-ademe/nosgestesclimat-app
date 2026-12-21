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
import type { QuestionSelection } from './questionSelection.ts'

interface Props {
  model: SimulatorModel
  situation: Situation
  foldedSteps: DottedName[]
  lockedFoldedSteps?: readonly DottedName[]
  questionSelection: QuestionSelection
}

const EMPTY_LOCKED_STEPS: readonly DottedName[] = []

const computeQuestions = memoize(
  (
    model: SimulatorModel,
    // Part of the memo key: evaluations read the engine's current situation.
    _situation: Situation,
    foldedSteps: DottedName[],
    lockedFoldedSteps: readonly DottedName[],
    questionSelection: QuestionSelection
  ) => {
    const categories = orderedTestCategoriesWithProfile
    const missingVariables = getMissingVariables({
      targets: model.targets,
      safeEvaluate: model.evaluate,
      everyQuestions: model.everyQuestions,
      everyMosaicChildrenWithParent: model.everyMosaicChildrenWithParent,
      questionSelection,
    })
    const remainingQuestions = getRemainingQuestions({
      everyQuestions: model.everyQuestions,
      everyMosaicChildrenWithParent: model.everyMosaicChildrenWithParent,
      foldedSteps,
      lockedFoldedSteps,
      missingVariables,
      questionSelection,
    })
    const foldedQuestions = getFoldedQuestions({
      foldedSteps,
      lockedFoldedSteps,
      everyQuestions: model.everyQuestions,
      questionSelection,
    })
    const relevantQuestions = getRelevantQuestions({
      foldedQuestions,
      remainingQuestions,
      missingVariables,
      questionSelection,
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
  lockedFoldedSteps = EMPTY_LOCKED_STEPS,
  questionSelection,
}: Props): QuestionModel {
  return computeQuestions(
    model,
    situation,
    foldedSteps,
    lockedFoldedSteps,
    questionSelection
  )
}
