'use client'

import { useDebug } from '@/hooks/useDebug'
import { useIsClient } from '@/hooks/useIsClient'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { invariant } from '@nosgestesclimat/core/lib/invariant'
import {
  createAnswerEditor,
  createCommitScheduler,
  getFormFlow,
  type AnswerDraft,
  type AnswerEditor,
  type FormFlow,
  type SimulationStatus,
  type Simulator,
} from '@nosgestesclimat/simulator'
import { useSearchParams } from 'next/navigation'
import type { PropsWithChildren } from 'react'
import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useOptimistic,
  useState,
} from 'react'
import { useOptionalSimulator } from '../simulator/SimulatorProvider'

const FormFlowContext = createContext<FormFlow | undefined>(undefined)

const AnswerEditorContext = createContext<AnswerEditor | undefined>(undefined)

/** The active URL-driven form flow, or undefined when outside FormFlowProvider or during SSR. */
export function useOptionalFormFlow(): FormFlow | undefined {
  return useContext(FormFlowContext)
}

/** The active URL-driven form flow. Throws when used outside an active FormFlowProvider. */
export function useFormFlow(): FormFlow {
  const flow = useContext(FormFlowContext)
  invariant(flow, 'useFormFlow() requires an active FormFlowProvider.')
  return flow
}

/** The active answer editor. Throws when used outside an active FormFlowProvider. */
export function useAnswerEditor(): AnswerEditor {
  const answerEditor = useContext(AnswerEditorContext)
  invariant(
    answerEditor,
    'useAnswerEditor() requires an active FormFlowProvider.'
  )
  return answerEditor
}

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
  initialStatus,
  children,
}: PropsWithChildren<{
  simulator: Simulator
  initialStatus?: SimulationStatus
}>) {
  const isClient = useIsClient()
  const isDebug = useDebug()
  const searchParams = useSearchParams()

  const urlQuestion = decodeQuestionParam(searchParams.get('question'))
  const [optimisticQuestion, setOptimisticQuestion] = useOptimistic(urlQuestion)
  const [persistedForgotten, setPersistedForgotten] = useState<DottedName[]>([])
  const [draft, setDraft] = useState<AnswerDraft | undefined>(undefined)
  const [commitScheduler] = useState(createCommitScheduler)

  const answerEditor = useMemo<AnswerEditor>(
    () =>
      createAnswerEditor({
        simulator,
        draft,
        setDraft,
        scheduler: commitScheduler,
      }),
    [simulator, draft, commitScheduler]
  )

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
      getFormFlow({
        simulator,
        status: initialStatus,
        requestedQuestion: optimisticQuestion,
        setRequestedQuestion: navigateToQuestion,
        isDebug,
        forgottenQuestions: persistedForgotten,
        setForgottenQuestions: setPersistedForgotten,
      }),
    [
      simulator,
      initialStatus,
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

  return (
    <FormFlowContext.Provider value={flow}>
      <AnswerEditorContext.Provider value={answerEditor}>
        {children}
      </AnswerEditorContext.Provider>
    </FormFlowContext.Provider>
  )
}

/** Provides the URL-driven form flow once the simulator is loaded on the client. */
export default function FormFlowProvider({
  initialStatus,
  children,
}: PropsWithChildren<{ initialStatus?: SimulationStatus }>) {
  const simulator = useOptionalSimulator()

  if (!simulator) {
    return (
      <FormFlowContext.Provider value={undefined}>
        {children}
      </FormFlowContext.Provider>
    )
  }

  return (
    <ActiveFormFlowProvider simulator={simulator} initialStatus={initialStatus}>
      {children}
    </ActiveFormFlowProvider>
  )
}
