import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { toTestCategory } from '../model/categories.ts'
import { getNamespace } from '../model/getNamespace.ts'
import type { Simulator } from '../simulator/createSimulator.ts'
import { applyForgottenQuestions } from './forgottenQuestions.ts'
import { deriveSimulationStatus, type SimulationStatus } from './status.ts'
import {
  getNextStep,
  getPrevStep,
  getProgression,
  resolveStep,
  type Step,
} from './step.ts'

export interface FormFlowOptions {
  simulator: Simulator
  status?: SimulationStatus
  requestedQuestion: DottedName | null
  setRequestedQuestion: (question: DottedName) => void
  forgottenQuestions: readonly DottedName[]
  setForgottenQuestions: (questions: DottedName[]) => void
  isDebug?: boolean
}

/** Resolve the current form step, question lists, and navigation actions for a controlled flow. */
export function getFormFlow({
  simulator,
  status: persistedStatus = 'not_started',
  requestedQuestion,
  setRequestedQuestion,
  forgottenQuestions,
  setForgottenQuestions,
  isDebug = false,
}: FormFlowOptions) {
  const baseQuestions = simulator.getQuestions()
  const step = resolveStep(baseQuestions, requestedQuestion, { isDebug })
  const currentQuestion = step.kind === 'question' ? step.question : null
  const currentCategory = toTestCategory(getNamespace(currentQuestion))
  const questions = applyForgottenQuestions(
    baseQuestions,
    currentQuestion,
    forgottenQuestions
  )
  const progression = getProgression(
    questions.relevantQuestions,
    currentQuestion
  )
  const prevStep = getPrevStep(questions.relevantQuestions, currentQuestion)
  const nextStep = getNextStep(questions.relevantQuestions, currentQuestion)

  const persistForgotten = (nextForgotten: DottedName[]) => {
    if (nextForgotten.length > forgottenQuestions.length) {
      setForgottenQuestions(nextForgotten)
    }
  }

  const advanceFrom = (question: DottedName): Step => {
    const nextQuestions = applyForgottenQuestions(
      simulator.getQuestions(),
      question,
      forgottenQuestions
    )
    persistForgotten(nextQuestions.forgottenQuestions)

    const target = getNextStep(nextQuestions.relevantQuestions, question)
    if (target.kind === 'question') {
      setRequestedQuestion(target.question)
    }
    return target
  }

  const dismissLastNotification = (question: DottedName) => {
    const lastNotification = simulator
      .getQuestion(question)
      .activeNotifications.at(-1)
    if (lastNotification) {
      simulator.dismissNotification(lastNotification)
    }
  }

  const goNext = (): Step => {
    if (!currentQuestion) return { kind: 'end' }

    if (!simulator.getQuestion(currentQuestion).isFolded) {
      simulator.foldQuestions([currentQuestion])
    }

    dismissLastNotification(currentQuestion)

    return advanceFrom(currentQuestion)
  }

  const skip = (): Step => {
    if (!currentQuestion) return { kind: 'end' }

    if (!simulator.getQuestion(currentQuestion).isFolded) {
      simulator.foldQuestions([currentQuestion])
    }

    return advanceFrom(currentQuestion)
  }

  const goPrev = (): Step | null => {
    if (!currentQuestion || !prevStep) return null

    dismissLastNotification(currentQuestion)
    persistForgotten(questions.forgottenQuestions)

    if (prevStep.kind === 'question') {
      setRequestedQuestion(prevStep.question)
    }
    return prevStep
  }

  const goTo = (question: DottedName): Step => {
    persistForgotten(questions.forgottenQuestions)

    const target = resolveStep(simulator.getQuestions(), question, { isDebug })
    if (target.kind === 'question') {
      setRequestedQuestion(target.question)
    }
    return target
  }

  return {
    step,
    /** Lifecycle status derived from the flow's live questions; a completed status never downgrades. */
    get status(): SimulationStatus {
      return deriveSimulationStatus(persistedStatus, simulator.getQuestions())
    },
    currentQuestion,
    currentCategory,
    progression,
    hasPrev: prevStep !== null,
    hasNext: nextStep.kind !== 'end',
    relevantQuestions: questions.relevantQuestions,
    remainingQuestions: questions.remainingQuestions,
    foldedQuestions: questions.foldedQuestions,
    questionsByCategories: questions.questionsByCategories,
    remainingQuestionsByCategories: questions.remainingQuestionsByCategories,
    missingVariables: questions.missingVariables,
    forgottenQuestions: questions.forgottenQuestions,
    goNext,
    goPrev,
    skip,
    goTo,
  }
}

export type FormFlow = ReturnType<typeof getFormFlow>
