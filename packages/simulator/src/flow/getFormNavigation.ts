import type { AnswerEditor } from '../drafts/createAnswerEditor.ts'
import {
  getAnswerDraftView,
  type AnswerDraftView,
} from '../drafts/getAnswerDraftView.ts'
import type { Simulator } from '../simulator/createSimulator.ts'
import type { FormFlow } from './getFormFlow.ts'
import type { Step } from './step.ts'

export interface FormNavigation {
  hasPrev: boolean
  hasNext: boolean
  canGoNext: boolean
  goNext: () => Step
  goPrev: () => Step | null
}

function hasAnswerDraft(answerDraft: AnswerDraftView | undefined): boolean {
  if (!answerDraft) return false
  if (
    answerDraft.kind === 'selectMosaic' ||
    answerDraft.kind === 'numberMosaic'
  ) {
    return (
      answerDraft.none ||
      answerDraft.children.some((child) => child.value !== undefined)
    )
  }
  return answerDraft.value !== undefined
}

/** Combine form flow and live answer drafts for next/previous navigation controls. */
export function getFormNavigation(
  flow: FormFlow,
  answerEditor: AnswerEditor,
  simulator: Simulator
): FormNavigation {
  const {
    currentQuestion,
    foldedQuestions,
    forgottenQuestions,
    hasPrev,
    hasNext,
    goPrev,
  } = flow
  const answerDraft = currentQuestion
    ? getAnswerDraftView(
        simulator.getQuestion(currentQuestion),
        answerEditor.draft,
        (answer, delayMs) => answerEditor.edit(currentQuestion, answer, delayMs)
      )
    : undefined

  const canGoNext =
    currentQuestion !== null &&
    answerDraft !== undefined &&
    answerDraft.outOfBoundsQuestions.length === 0 &&
    (foldedQuestions.includes(currentQuestion) ||
      (forgottenQuestions.includes(currentQuestion) &&
        hasAnswerDraft(answerDraft)))

  const goNext = (): Step => {
    answerEditor.commit()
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
