'use client'

import {
  EMPTY_FOLDED_STEPS,
  EMPTY_SITUATION,
  useOptionalSimulation,
  useOptionalSimulator,
  useSimulator,
  useUser,
} from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { orderedTestCategoriesWithProfile } from '@nosgestesclimat/simulator'
import { notFound } from 'next/navigation'
import type { PropsWithChildren } from 'react'
import { useMemo } from 'react'
import FormContext from './context'
import { useCurrent } from './hooks/useCurrent'
import useQuestions from './hooks/useQuestions'
import useQuestionsWithForgottenAtTheEnd from './hooks/useQuestionsWithForgottenAtTheEnd'
import useSimulationStatus from './hooks/useSimulationStatus'

interface Props {
  root: DottedName
}

function FormProvider({ root, children }: PropsWithChildren<Props>) {
  const simulator = useSimulator()

  // Also reached from the actions detail routes, where there may be no simulation.
  const simulation = useOptionalSimulation()
  const situation = simulation?.situation ?? EMPTY_SITUATION
  const foldedSteps = simulation?.foldedSteps ?? EMPTY_FOLDED_STEPS
  const { updateCurrentSimulation } = useUser()

  const {
    remainingQuestions,
    relevantAnsweredQuestions,
    relevantQuestions,
    questionsByCategories,
    missingVariables,
  } = useQuestions({
    root,
    safeEvaluate: simulator.evaluate,
    categories: orderedTestCategoriesWithProfile,
    subcategories: simulator.subcategories,
    foldedSteps,
    situation,
    everyQuestions: simulator.everyQuestions,
    everyMosaicChildrenWithParent: simulator.everyMosaicChildrenWithParent,
  })

  const { currentQuestion, setCurrentQuestion, currentCategory } = useCurrent(
    relevantAnsweredQuestions,
    remainingQuestions
  )

  const {
    relevantQuestions: reorderedRelevantQuestions,
    remainingQuestions: reorderedRemainingQuestions,
    forgottenQuestions,
  } = useQuestionsWithForgottenAtTheEnd({
    relevantQuestions,
    remainingQuestions,
    currentQuestion,
  })

  const reorderedQuestionsByCategories = useMemo(
    () =>
      Object.fromEntries(
        orderedTestCategoriesWithProfile.map((category) => [
          category,
          reorderedRelevantQuestions.filter((question) =>
            questionsByCategories[category].includes(question)
          ),
        ])
      ) as Record<DottedName, DottedName[]>,
    [questionsByCategories, reorderedRelevantQuestions]
  )

  const reorderedRemainingQuestionsByCategories = useMemo(
    () =>
      Object.fromEntries(
        orderedTestCategoriesWithProfile.map((category) => [
          category,
          reorderedQuestionsByCategories[category].filter((question) =>
            reorderedRemainingQuestions.includes(question)
          ),
        ])
      ) as Record<DottedName, DottedName[]>,
    [reorderedQuestionsByCategories, reorderedRemainingQuestions]
  )

  useSimulationStatus({
    categories: orderedTestCategoriesWithProfile,
    remainingQuestions: reorderedRemainingQuestions,
    relevantQuestions: reorderedRelevantQuestions,
    updateCurrentSimulation,
    currentStoredStatus: simulation?.status,
  })

  return (
    <FormContext.Provider
      value={{
        questionsByCategories: reorderedQuestionsByCategories,
        relevantQuestions: reorderedRelevantQuestions,
        remainingQuestions: reorderedRemainingQuestions,
        relevantAnsweredQuestions,
        currentQuestion,
        currentCategory,
        setCurrentQuestion,
        missingVariables,
        remainingQuestionsByCategories: reorderedRemainingQuestionsByCategories,
        forgottenQuestions,
      }}>
      {children}
    </FormContext.Provider>
  )
}

/**
 * This is not the real provider but a failsafe: if root is invalid we do not go further
 */
export default function FailSafeFormProvider({
  root = 'bilan',
  children,
}: PropsWithChildren<{
  root?: DottedName
}>) {
  const simulator = useOptionalSimulator()

  const isRootSafe = useMemo<boolean>(() => {
    if (!simulator) return true

    return simulator.evaluate(root) ? true : false
  }, [simulator, root])

  if (!isRootSafe) {
    notFound()
  }
  return <FormProvider root={root}>{children}</FormProvider>
}
