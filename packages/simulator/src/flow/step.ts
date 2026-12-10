import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { QuestionModel } from '../simulator/questions/getQuestions.ts'

export type Step = { kind: 'question'; question: DottedName } | { kind: 'end' }

export interface StepPosition {
  currentIndex: number
  totalQuestions: number
}

export interface ResolveStepOptions {
  isDebug?: boolean
}

type ResolvableQuestions = Pick<
  QuestionModel,
  'foldedQuestions' | 'remainingQuestions' | 'relevantQuestions'
>

export function resolveStep(
  questions: ResolvableQuestions,
  requestedQuestion?: DottedName | null,
  options?: ResolveStepOptions
): Step {
  const firstRemaining = questions.remainingQuestions[0]

  if (requestedQuestion) {
    const requestedIndex =
      questions.relevantQuestions.indexOf(requestedQuestion)
    if (requestedIndex !== -1) {
      const previousQuestion =
        requestedIndex > 0
          ? questions.relevantQuestions[requestedIndex - 1]
          : null
      const isAllowed =
        questions.foldedQuestions.includes(requestedQuestion) ||
        requestedQuestion === firstRemaining ||
        // Keeps forward navigation from bouncing back when a folded question
        // unlocked an earlier remaining question in the base order.
        (previousQuestion !== null &&
          questions.foldedQuestions.includes(previousQuestion)) ||
        options?.isDebug === true

      if (isAllowed) {
        return { kind: 'question', question: requestedQuestion }
      }
    }
  }

  if (firstRemaining) {
    return { kind: 'question', question: firstRemaining }
  }

  return { kind: 'end' }
}

export function getNextStep(
  relevantQuestions: readonly DottedName[],
  currentQuestion: DottedName | null
): Step {
  if (!currentQuestion) return { kind: 'end' }
  const currentIndex = relevantQuestions.indexOf(currentQuestion)
  if (currentIndex === -1) return { kind: 'end' }
  const nextQuestion = relevantQuestions[currentIndex + 1]
  return nextQuestion
    ? { kind: 'question', question: nextQuestion }
    : { kind: 'end' }
}

export function getPrevStep(
  relevantQuestions: readonly DottedName[],
  currentQuestion: DottedName | null
): Step | null {
  if (!currentQuestion) return null
  const currentIndex = relevantQuestions.indexOf(currentQuestion)
  if (currentIndex <= 0) return null
  return { kind: 'question', question: relevantQuestions[currentIndex - 1] }
}

export function getStepPosition(
  relevantQuestions: readonly DottedName[],
  currentQuestion: DottedName | null
): StepPosition {
  const currentIndex = currentQuestion
    ? relevantQuestions.indexOf(currentQuestion)
    : -1
  return {
    currentIndex,
    totalQuestions: relevantQuestions.length,
  }
}
