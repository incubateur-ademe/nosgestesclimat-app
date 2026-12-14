import type { AnswerDrafts } from '../drafts/createAnswerDrafts.ts'
import type { AnswerView } from '../drafts/getAnswerView.ts'
import type { FormFlow } from './getFormFlow.ts'
import type { Step } from './step.ts'

export interface FormNavigation {
  hasPrev: boolean
  hasNext: boolean
  canGoNext: boolean
  goNext: () => Step
  goPrev: () => Step | null
}

function hasAnswer(answer: AnswerView | undefined): boolean {
  if (!answer) return false
  if (answer.kind === 'selectMosaic' || answer.kind === 'numberMosaic') {
    return (
      answer.none || answer.children.some((child) => child.value !== undefined)
    )
  }
  return answer.value !== undefined
}

/** Combine form flow and live answer drafts for next/previous navigation controls. */
export function getFormNavigation(
  flow: FormFlow,
  answerDrafts: AnswerDrafts
): FormNavigation {
  const {
    currentQuestion,
    foldedQuestions,
    forgottenQuestions,
    hasPrev,
    hasNext,
    goPrev,
  } = flow
  const draft = currentQuestion ? answerDrafts.getAnswer(currentQuestion) : null

  const canGoNext =
    currentQuestion !== null &&
    draft !== null &&
    draft.outOfBoundsQuestions.length === 0 &&
    (foldedQuestions.includes(currentQuestion) ||
      (forgottenQuestions.includes(currentQuestion) && hasAnswer(draft.answer)))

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
