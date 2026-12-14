import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { TestCategory } from '../model/categories.ts'
import type { QuestionModel } from '../simulator/questions/getQuestions.ts'

export interface FlowQuestions extends QuestionModel {
  forgottenQuestions: DottedName[]
}

function detectForgottenQuestions({
  relevantQuestions,
  remainingQuestions,
  currentQuestion,
  persistedForgotten,
}: {
  relevantQuestions: readonly DottedName[]
  remainingQuestions: readonly DottedName[]
  currentQuestion: DottedName | null
  persistedForgotten: readonly DottedName[]
}): DottedName[] {
  if (!currentQuestion) return []

  // Once answering a forgotten question, any new remaining question it opens
  // belongs to the same trailing block regardless of base order.
  if (persistedForgotten.includes(currentQuestion)) {
    return remainingQuestions.filter(
      (question) => !persistedForgotten.includes(question)
    )
  }

  if (relevantQuestions.at(-1) !== currentQuestion) {
    return []
  }

  const currentIndex = relevantQuestions.indexOf(currentQuestion)
  return remainingQuestions.filter(
    (question) => relevantQuestions.indexOf(question) < currentIndex
  )
}

function moveToEnd(
  questions: readonly DottedName[],
  forgotten: ReadonlySet<DottedName>
): DottedName[] {
  return [
    ...questions.filter((question) => !forgotten.has(question)),
    ...questions.filter((question) => forgotten.has(question)),
  ]
}

function reorderByCategories(
  byCategories: Record<TestCategory, DottedName[]>,
  forgotten: ReadonlySet<DottedName>
): Record<TestCategory, DottedName[]> {
  return Object.fromEntries(
    (Object.entries(byCategories) as [TestCategory, DottedName[]][]).map(
      ([category, questions]) => [category, moveToEnd(questions, forgotten)]
    )
  ) as Record<TestCategory, DottedName[]>
}

/** Detect forgotten questions at the end of the base order and move them after the rest. */
export function applyForgottenQuestions(
  questions: QuestionModel,
  currentQuestion: DottedName | null,
  persistedForgotten: readonly DottedName[] = []
): FlowQuestions {
  const newlyForgotten = detectForgottenQuestions({
    relevantQuestions: questions.relevantQuestions,
    remainingQuestions: questions.remainingQuestions,
    currentQuestion,
    persistedForgotten,
  })

  const forgottenQuestions = [
    ...persistedForgotten,
    ...newlyForgotten.filter(
      (question) => !persistedForgotten.includes(question)
    ),
  ]

  if (forgottenQuestions.length === 0) {
    return { ...questions, forgottenQuestions: [] }
  }

  const forgottenSet = new Set(forgottenQuestions)

  return {
    ...questions,
    relevantQuestions: moveToEnd(questions.relevantQuestions, forgottenSet),
    remainingQuestions: moveToEnd(questions.remainingQuestions, forgottenSet),
    questionsByCategories: reorderByCategories(
      questions.questionsByCategories,
      forgottenSet
    ),
    remainingQuestionsByCategories: reorderByCategories(
      questions.remainingQuestionsByCategories,
      forgottenSet
    ),
    forgottenQuestions,
  }
}
