import type { AnswerDrafts } from '../drafts/createAnswerDrafts.ts'
import type { FormFlow } from './createFormFlow.ts'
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
  answerDrafts: AnswerDrafts
): FormNavigation {
  const { currentQuestion, forgottenQuestions, hasPrev, hasNext, goPrev } = flow
  const view = currentQuestion
    ? answerDrafts.getQuestion(currentQuestion)
    : null

  const canGoNext =
    currentQuestion !== null &&
    view !== null &&
    view.outOfBoundsQuestions.length === 0 &&
    (view.isFolded ||
      (forgottenQuestions.includes(currentQuestion) && !view.isMissing))

  const goNext = (): Step => {
    if (flow.currentQuestion) {
      answerDrafts.commitDraft(flow.currentQuestion)
    }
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
