import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import type { Entries, MissingVariables, SafeEvaluate } from '../../types.ts'
import {
  MUST_ASK_QUESTIONS,
  MUST_NOT_ASK_QUESTIONS,
  NON_PRIORITY_QUESTIONS,
  PRIORITY_QUESTIONS,
} from './constants.ts'
import { getSortedQuestionsList } from './getSortedQuestionsList.ts'

export function getMissingVariables({
  root,
  safeEvaluate,
  everyQuestions,
  everyMosaicChildrenWithParent,
}: {
  root: DottedName
  safeEvaluate: SafeEvaluate
  everyQuestions: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
}): MissingVariables {
  const tempMissingVariables = Object.fromEntries(
    (
      Object.entries(
        safeEvaluate(root)?.missingVariables || {}
      ) as Entries<MissingVariables>
    ).filter((missingVariable) => everyQuestions.includes(missingVariable[0]))
  ) as MissingVariables

  // We take every mosaic parent to add it to the missing variables with the max score of its children
  ;(
    Object.entries(everyMosaicChildrenWithParent) as [
      DottedName,
      DottedName[],
    ][]
  ).forEach(([mosaicParent, mosaicChildren]) => {
    // We avoid considering raw missing variable for mosaic parent but calculate score from children
    if (tempMissingVariables[mosaicParent]) {
      delete tempMissingVariables[mosaicParent]
    }
    const isMosaicParentNotApplicable =
      safeEvaluate({
        'est non applicable': mosaicParent,
      })?.nodeValue === true

    if (isMosaicParentNotApplicable) {
      delete tempMissingVariables[mosaicParent]
      mosaicChildren.forEach((mosaicChild) => {
        delete tempMissingVariables[mosaicChild]
      })
    }
    const maxMissingVariableScoreInMosaic = Math.max(
      ...mosaicChildren.map((child) => {
        return tempMissingVariables[child] || 0
      })
    )
    if (
      !isNaN(maxMissingVariableScoreInMosaic) &&
      maxMissingVariableScoreInMosaic > 0
    ) {
      tempMissingVariables[mosaicParent] = maxMissingVariableScoreInMosaic
      mosaicChildren.forEach((mosaicChild) => {
        delete tempMissingVariables[mosaicChild]
      })
    }
  })

  // We artificially add some questions in the missing variables.
  MUST_ASK_QUESTIONS.forEach((dottedName) => {
    tempMissingVariables[dottedName] = 1
  })

  // We artificially set the missing variables of the whiteList to a high value
  PRIORITY_QUESTIONS.forEach((dottedName) => {
    if (dottedName in tempMissingVariables) {
      tempMissingVariables[dottedName] += 100000
    }
  })

  // We artificially set the missing variables of the blackList to a negative value
  NON_PRIORITY_QUESTIONS.forEach((dottedName) => {
    if (dottedName in tempMissingVariables) {
      tempMissingVariables[dottedName] -= 1000
    }
  })

  return tempMissingVariables
}

export function getRemainingQuestions({
  everyQuestions,
  everyMosaicChildrenWithParent,
  foldedSteps,
  missingVariables,
  categories,
  subcategories,
}: {
  everyQuestions: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
  foldedSteps: DottedName[]
  missingVariables: MissingVariables
  categories: DottedName[]
  subcategories: DottedName[]
}): DottedName[] {
  // We take every questions
  const questionsToSort = everyQuestions
    // We remove all that are in mosaics,
    .filter(
      (question) =>
        !Object.values(everyMosaicChildrenWithParent)
          .flat()
          .find((mosaic) => mosaic === question)
    )
    // all that are in folded steps
    .filter((question) => !foldedSteps.includes(question))
    // and all that are not missing
    .filter((question) =>
      Object.keys(missingVariables).find((missingVariable) =>
        missingVariable.includes(question)
      )
    )
    .filter((question) => !MUST_NOT_ASK_QUESTIONS.has(question))
  // then we sort them by category, subcategory and missing variables
  return getSortedQuestionsList({
    questions: questionsToSort,
    categories,
    subcategories,
    missingVariables,
  })
}

export function getRelevantAnsweredQuestions({
  foldedSteps,
  everyQuestions,
}: {
  foldedSteps: DottedName[]
  everyQuestions: DottedName[]
}): DottedName[] {
  return foldedSteps.filter((foldedStep) => {
    // checks that there is still a question associated to the folded step
    if (!everyQuestions.includes(foldedStep)) {
      return false
    }
    return true
  })
}

export function getRelevantQuestions({
  relevantAnsweredQuestions,
  remainingQuestions,
  categories,
  subcategories,
  missingVariables,
}: {
  relevantAnsweredQuestions: DottedName[]
  remainingQuestions: DottedName[]
  categories: DottedName[]
  subcategories: DottedName[]
  missingVariables: MissingVariables
}): DottedName[] {
  return getSortedQuestionsList({
    questions: [
      /**
       * We add every answered questions to display and every not answered
       * questions to display to get every relevant questions
       */
      ...relevantAnsweredQuestions,
      ...remainingQuestions,
    ].filter((question) => !MUST_NOT_ASK_QUESTIONS.has(question)),
    categories,
    subcategories,
    missingVariables,
  })
}

export function getQuestionsByCategories({
  categories,
  sortedRelevantQuestions,
}: {
  categories: DottedName[]
  sortedRelevantQuestions: DottedName[]
}): Record<DottedName, DottedName[]> {
  return categories.reduce(
    (accumulator, currentValue) => ({
      ...accumulator,
      [currentValue]: sortedRelevantQuestions.filter((question) =>
        // We check that the question is in the current category
        utils.ruleParent(question).includes(currentValue)
      ),
    }),
    {} as Record<DottedName, DottedName[]>
  )
}

export function getRemainingQuestionsByCategories({
  questionsByCategories,
  remainingQuestions,
}: {
  questionsByCategories: Record<DottedName, DottedName[]>
  remainingQuestions: DottedName[]
}): Record<DottedName, DottedName[]> {
  return Object.entries(questionsByCategories).reduce(
    (accumulator, [category, questions]) => ({
      ...accumulator,
      [category]: questions.filter((question) =>
        remainingQuestions.includes(question)
      ),
    }),
    {} as Record<DottedName, DottedName[]>
  )
}
