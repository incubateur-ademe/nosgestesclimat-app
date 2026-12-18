import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { toTestCategory, type TestCategory } from '../../model/categories.ts'
import { getNamespace } from '../../model/getNamespace.ts'
import type { Entries, MissingVariables, SafeEvaluate } from '../../types.ts'
import {
  getQuestionNamespaceRank,
  isSelectedQuestion,
  type QuestionSelection,
} from './questionSelection.ts'

// Selected questions not read by `bilan` that still need to be asked.
const UNREFERENCED_QUESTIONS = new Set<DottedName>([
  'logement . lieu de vie',
  'profil . âge',
])

export function getMissingVariables({
  root,
  safeEvaluate,
  everyQuestions,
  everyMosaicChildrenWithParent,
  questionSelection,
}: {
  root: DottedName
  safeEvaluate: SafeEvaluate
  everyQuestions: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
  questionSelection: QuestionSelection
}): MissingVariables {
  const tempMissingVariables = Object.fromEntries(
    (
      Object.entries(
        safeEvaluate(root)?.missingVariables || {}
      ) as Entries<MissingVariables>
    ).filter(
      ([missingVariable]) =>
        everyQuestions.includes(missingVariable) &&
        isSelectedQuestion(missingVariable, questionSelection)
    )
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

  questionSelection.forEach((question) => {
    if (
      UNREFERENCED_QUESTIONS.has(question) &&
      everyQuestions.includes(question) &&
      !(question in everyMosaicChildrenWithParent) &&
      !(question in tempMissingVariables) &&
      safeEvaluate({ 'est non applicable': question })?.nodeValue !== true
    ) {
      tempMissingVariables[question] = 1
    }
  })

  return tempMissingVariables
}

export function getRemainingQuestions({
  everyQuestions,
  everyMosaicChildrenWithParent,
  foldedSteps,
  missingVariables,
  questionSelection,
}: {
  everyQuestions: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
  foldedSteps: DottedName[]
  missingVariables: MissingVariables
  questionSelection: QuestionSelection
}): DottedName[] {
  const mosaicChildren = new Set(
    Object.values(everyMosaicChildrenWithParent).flat()
  )

  const questionsToSort = everyQuestions
    .filter((question) => !mosaicChildren.has(question))
    .filter((question) => !foldedSteps.includes(question))
    .filter((question) => question in missingVariables)
    .filter((question) => isSelectedQuestion(question, questionSelection))

  return questionsToSort.sort((a, b) => {
    const rankDiff =
      getQuestionNamespaceRank(a, questionSelection) -
      getQuestionNamespaceRank(b, questionSelection)
    if (rankDiff !== 0) return rankDiff
    return (missingVariables[b] ?? 0) - (missingVariables[a] ?? 0)
  })
}

export function getFoldedQuestions({
  foldedSteps,
  everyQuestions,
  questionSelection,
}: {
  foldedSteps: DottedName[]
  everyQuestions: DottedName[]
  questionSelection: QuestionSelection
}): DottedName[] {
  return foldedSteps.filter(
    (foldedStep) =>
      everyQuestions.includes(foldedStep) &&
      isSelectedQuestion(foldedStep, questionSelection)
  )
}

export function getRelevantQuestions({
  foldedQuestions,
  remainingQuestions,
  missingVariables,
  questionSelection,
}: {
  foldedQuestions: DottedName[]
  remainingQuestions: DottedName[]
  missingVariables: MissingVariables
  questionSelection: QuestionSelection
}): DottedName[] {
  const remaining = new Set(remainingQuestions)

  return [...foldedQuestions, ...remainingQuestions].sort((a, b) => {
    const rankDiff =
      getQuestionNamespaceRank(a, questionSelection) -
      getQuestionNamespaceRank(b, questionSelection)
    if (rankDiff !== 0) return rankDiff
    const aIsRemaining = remaining.has(a)
    const bIsRemaining = remaining.has(b)
    if (aIsRemaining !== bIsRemaining) return aIsRemaining ? 1 : -1
    if (aIsRemaining) {
      return (missingVariables[b] ?? 0) - (missingVariables[a] ?? 0)
    }
    return 0
  })
}

export function getQuestionsByCategories({
  categories,
  sortedRelevantQuestions,
}: {
  categories: TestCategory[]
  sortedRelevantQuestions: DottedName[]
}): Record<TestCategory, DottedName[]> {
  return categories.reduce(
    (accumulator, currentValue) => ({
      ...accumulator,
      [currentValue]: sortedRelevantQuestions.filter(
        (question) => toTestCategory(getNamespace(question)) === currentValue
      ),
    }),
    {} as Record<TestCategory, DottedName[]>
  )
}

export function getRemainingQuestionsByCategories({
  questionsByCategories,
  remainingQuestions,
}: {
  questionsByCategories: Record<TestCategory, DottedName[]>
  remainingQuestions: DottedName[]
}): Record<TestCategory, DottedName[]> {
  return (
    Object.entries(questionsByCategories) as [TestCategory, DottedName[]][]
  ).reduce(
    (accumulator, [category, questions]) => ({
      ...accumulator,
      [category]: questions.filter((question) =>
        remainingQuestions.includes(question)
      ),
    }),
    {} as Record<TestCategory, DottedName[]>
  )
}
