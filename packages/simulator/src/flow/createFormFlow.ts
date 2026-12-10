import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { TestCategory } from '../model/categories.ts'
import { getNamespace } from '../model/getNamespace.ts'
import type { Simulator } from '../simulator/createSimulator.ts'
import type { QuestionModel } from '../simulator/questions/getQuestions.ts'
import type { MissingVariables } from '../types.ts'
import {
  applyForgottenQuestions,
  type FlowQuestions,
} from './forgottenQuestions.ts'
import {
  getNextStep,
  getPrevStep,
  getStepPosition,
  resolveStep,
  type Step,
  type StepPosition,
} from './step.ts'

export interface FormFlowOptions {
  simulator: Simulator
  requestedQuestion?: DottedName | null
  setRequestedQuestion?: (question: DottedName) => void
  isDebug?: boolean
  forgottenQuestions?: readonly DottedName[]
  setForgottenQuestions?: (questions: DottedName[]) => void
}

/** Coordinate step resolution, forgotten questions, and form navigation actions. */
export function createFormFlow({
  simulator,
  requestedQuestion: initialRequested,
  setRequestedQuestion: externalSetRequestedQuestion,
  isDebug = false,
  forgottenQuestions: initialForgotten,
  setForgottenQuestions: externalSetForgottenQuestions,
}: FormFlowOptions) {
  let currentRequested: DottedName | null = initialRequested ?? null
  let persistedForgotten: readonly DottedName[] = initialForgotten ?? []
  let cached:
    | {
        baseQuestions: QuestionModel
        requested: DottedName | null
        persistedForgotten: readonly DottedName[]
        step: Step
        currentQuestion: DottedName | null
        currentCategory: DottedName | null
        questions: FlowQuestions
        position: StepPosition
        prevStep: Step | null
        nextStep: Step
      }
    | undefined

  const getSnapshot = () => {
    const baseQuestions = simulator.getQuestions()
    if (
      cached &&
      cached.baseQuestions === baseQuestions &&
      cached.requested === currentRequested &&
      cached.persistedForgotten === persistedForgotten
    ) {
      return cached
    }

    const step = resolveStep(baseQuestions, currentRequested, { isDebug })
    const currentQuestion = step.kind === 'question' ? step.question : null
    const currentCategory = getNamespace(currentQuestion) ?? null
    const questions = applyForgottenQuestions(
      baseQuestions,
      currentQuestion,
      persistedForgotten
    )
    const position = getStepPosition(
      questions.relevantQuestions,
      currentQuestion
    )
    const prevStep = getPrevStep(questions.relevantQuestions, currentQuestion)
    const nextStep = getNextStep(questions.relevantQuestions, currentQuestion)

    cached = {
      baseQuestions,
      requested: currentRequested,
      persistedForgotten,
      step,
      currentQuestion,
      currentCategory,
      questions,
      position,
      prevStep,
      nextStep,
    }
    return cached
  }

  const persistForgotten = (forgotten: DottedName[]) => {
    if (forgotten.length <= persistedForgotten.length) return
    persistedForgotten = forgotten
    externalSetForgottenQuestions?.(forgotten)
  }

  const advanceFrom = (currentQuestion: DottedName): Step => {
    const questions = applyForgottenQuestions(
      simulator.getQuestions(),
      currentQuestion,
      persistedForgotten
    )
    persistForgotten(questions.forgottenQuestions)

    const target = getNextStep(questions.relevantQuestions, currentQuestion)
    if (externalSetRequestedQuestion) {
      // Keep controlled flows anchored to this render's question so a second call
      // before re-render stays idempotent.
      currentRequested = currentQuestion
      if (target.kind === 'question') {
        externalSetRequestedQuestion(target.question)
      }
    } else {
      currentRequested =
        target.kind === 'question' ? target.question : currentQuestion
    }
    return target
  }

  const dismissLastNotification = (question: DottedName) => {
    const lastNotification = simulator
      .getRule(question)
      .activeNotifications.at(-1)
    if (lastNotification) {
      simulator.dismissNotification(lastNotification)
    }
  }

  const goNext = (): Step => {
    const { currentQuestion } = getSnapshot()
    if (!currentQuestion) return { kind: 'end' }

    if (!simulator.getRule(currentQuestion).isFolded) {
      simulator.foldQuestions([currentQuestion])
    }

    dismissLastNotification(currentQuestion)

    return advanceFrom(currentQuestion)
  }

  const skip = (): Step => {
    const { currentQuestion } = getSnapshot()
    if (!currentQuestion) return { kind: 'end' }

    if (!simulator.getRule(currentQuestion).isFolded) {
      simulator.foldQuestions([currentQuestion])
    }

    return advanceFrom(currentQuestion)
  }

  const goPrev = (): Step | null => {
    const { currentQuestion, questions, prevStep } = getSnapshot()
    if (!currentQuestion || !prevStep) return null

    dismissLastNotification(currentQuestion)
    persistForgotten(questions.forgottenQuestions)

    if (prevStep.kind === 'question') {
      if (externalSetRequestedQuestion) {
        currentRequested = currentQuestion
        externalSetRequestedQuestion(prevStep.question)
      } else {
        currentRequested = prevStep.question
      }
    }
    return prevStep
  }

  const goTo = (question: DottedName): Step => {
    const { questions } = getSnapshot()
    persistForgotten(questions.forgottenQuestions)

    const target = resolveStep(simulator.getQuestions(), question, { isDebug })
    if (target.kind === 'question') {
      if (externalSetRequestedQuestion) {
        externalSetRequestedQuestion(target.question)
      } else {
        currentRequested = target.question
      }
    }
    return target
  }

  return {
    get step(): Step {
      return getSnapshot().step
    },
    get currentQuestion(): DottedName | null {
      return getSnapshot().currentQuestion
    },
    get currentCategory(): DottedName | null {
      return getSnapshot().currentCategory
    },
    get currentIndex(): number {
      return getSnapshot().position.currentIndex
    },
    get totalQuestions(): number {
      return getSnapshot().position.totalQuestions
    },
    get hasPrev(): boolean {
      return getSnapshot().prevStep !== null
    },
    get hasNext(): boolean {
      return getSnapshot().nextStep.kind !== 'end'
    },
    get relevantQuestions(): DottedName[] {
      return getSnapshot().questions.relevantQuestions
    },
    get remainingQuestions(): DottedName[] {
      return getSnapshot().questions.remainingQuestions
    },
    get foldedQuestions(): DottedName[] {
      return getSnapshot().questions.foldedQuestions
    },
    get questionsByCategories(): Record<TestCategory, DottedName[]> {
      return getSnapshot().questions.questionsByCategories
    },
    get remainingQuestionsByCategories(): Record<TestCategory, DottedName[]> {
      return getSnapshot().questions.remainingQuestionsByCategories
    },
    get missingVariables(): MissingVariables {
      return getSnapshot().questions.missingVariables
    },
    get forgottenQuestions(): DottedName[] {
      return getSnapshot().questions.forgottenQuestions
    },
    goNext,
    goPrev,
    skip,
    goTo,
  }
}

export type FormFlow = ReturnType<typeof createFormFlow>
