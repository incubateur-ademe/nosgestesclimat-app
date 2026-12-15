import type { AnswerDraftView } from '../drafts/getAnswerDraftView.ts'
import type { FormFlow } from './getFormFlow.ts'
import type { Step } from './step.ts'

export interface FormNavigation {
  hasPrev: boolean
  hasNext: boolean
  canGoNext: boolean
  goNext: () => Step
  goPrev: () => Step | null
}

/** Combine form flow and live answer drafts for next/previous navigation controls. */
export function getFormNavigation(
  flow: FormFlow,
  answerDraft: AnswerDraftView | undefined,
  commitDraft: () => void
): FormNavigation {
  const {
    currentQuestion,
    foldedQuestions,
    forgottenQuestions,
    hasPrev,
    hasNext,
    goPrev,
  } = flow

  const canGoNext =
    currentQuestion !== null &&
    answerDraft !== undefined &&
    answerDraft.outOfBoundsQuestions.length === 0 &&
    (foldedQuestions.includes(currentQuestion) ||
      (forgottenQuestions.includes(currentQuestion) && answerDraft.hasAnswer))

  const goNext = (): Step => {
    commitDraft()
    return flow.goNext()
  }

  return {
    hasPrev,
    hasNext,
    canGoNext,
    goNext,
    goPrev,
  }
}
