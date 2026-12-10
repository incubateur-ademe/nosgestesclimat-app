'use client'

import { useDebug } from '@/hooks/useDebug'
import { useIsClient } from '@/hooks/useIsClient'
import {
  useOptionalSimulation,
  useOptionalSimulator,
  useUser,
} from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  createFormFlow,
  type FormFlow,
  type Simulator,
} from '@nosgestesclimat/simulator'
import { notFound, useSearchParams } from 'next/navigation'
import type { PropsWithChildren } from 'react'
import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useOptimistic,
  useState,
} from 'react'
import { FormFlowContext } from './context'
import useSimulationStatus from './hooks/useSimulationStatus'

function decodeQuestionParam(param: string | null): DottedName | null {
  if (!param) return null
  let decoded: string
  try {
    decoded = decodeURI(param)
  } catch {
    decoded = param
  }
  return decoded.replaceAll('.', ' . ').replaceAll('_', ' ') as DottedName
}

function encodeQuestionParam(question: DottedName): string {
  return question.replaceAll(' . ', '.').replaceAll(' ', '_')
}

function buildQuestionUrl(question: DottedName): string {
  const url = new URL(window.location.href)
  url.searchParams.set('question', encodeQuestionParam(question))
  return `${url.pathname}${url.search}${url.hash}`
}

function ActiveFormFlowProvider({
  simulator,
  children,
}: PropsWithChildren<{ simulator: Simulator }>) {
  const simulation = useOptionalSimulation()
  const { updateCurrentSimulation } = useUser()
  const isClient = useIsClient()
  const isDebug = useDebug()
  const searchParams = useSearchParams()

  const urlQuestion = decodeQuestionParam(searchParams.get('question'))
  const [optimisticQuestion, setOptimisticQuestion] = useOptimistic(urlQuestion)
  const [persistedForgotten, setPersistedForgotten] = useState<DottedName[]>([])

  const navigateToQuestion = useCallback(
    (question: DottedName) => {
      startTransition(() => {
        setOptimisticQuestion(question)
        window.history.replaceState(null, '', buildQuestionUrl(question))
      })
    },
    [setOptimisticQuestion]
  )

  const flow = useMemo<FormFlow>(
    () =>
      createFormFlow({
        simulator,
        requestedQuestion: optimisticQuestion,
        setRequestedQuestion: navigateToQuestion,
        isDebug,
        forgottenQuestions: persistedForgotten,
        setForgottenQuestions: setPersistedForgotten,
      }),
    [
      simulator,
      optimisticQuestion,
      navigateToQuestion,
      isDebug,
      persistedForgotten,
    ]
  )

  const { currentQuestion } = flow

  // Wait for hydration so `useDebug()` settles, then defer past passive effects
  // so Next's AppRouter patches replaceState first.
  useEffect(() => {
    if (
      !isClient ||
      !currentQuestion ||
      currentQuestion === urlQuestion ||
      optimisticQuestion !== urlQuestion
    ) {
      return
    }
    let cancelled = false
    queueMicrotask(() => {
      if (cancelled) return
      window.history.replaceState(null, '', buildQuestionUrl(currentQuestion))
    })
    return () => {
      cancelled = true
    }
  }, [isClient, currentQuestion, urlQuestion, optimisticQuestion])

  useSimulationStatus({
    remainingQuestions: flow.remainingQuestions,
    relevantQuestions: flow.relevantQuestions,
    updateCurrentSimulation,
    currentStoredStatus: simulation?.status,
  })

  return (
    <FormFlowContext.Provider value={flow}>{children}</FormFlowContext.Provider>
  )
}

/** Provides the URL-driven form flow once the simulator is loaded on the client. */
export default function FormFlowProvider({
  root = 'bilan',
  children,
}: PropsWithChildren<{ root?: DottedName }>) {
  const simulator = useOptionalSimulator()

  if (!simulator) {
    return (
      <FormFlowContext.Provider value={undefined}>
        {children}
      </FormFlowContext.Provider>
    )
  }

  if (!simulator.hasRule(root)) {
    notFound()
  }

  return (
    <ActiveFormFlowProvider simulator={simulator}>
      {children}
    </ActiveFormFlowProvider>
  )
}
