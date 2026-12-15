'use client'

import { useAnswerEditor } from '@/providers/form/FormFlowProvider'
import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  getAnswerDraftView,
  type AnswerDraftView,
} from '@nosgestesclimat/simulator'
import { useEffect, useMemo } from 'react'

/** Binding: the interactive answer draft state and live bounds, flushing pending commits on unmount. */
export default function useAnswerDraft(
  question: DottedName | null
): AnswerDraftView | undefined {
  const simulator = useSimulator()
  const questionProjection = useMemo(
    () => (question ? simulator.getQuestion(question) : undefined),
    [simulator, question]
  )
  const answerEditor = useAnswerEditor()

  useEffect(
    () => () => answerEditor.flush(),
    // Flushing on every draft update would commit mid-typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [question]
  )

  return useMemo(
    () =>
      questionProjection &&
      getAnswerDraftView(
        questionProjection,
        answerEditor.draft,
        (answer, delayMs) =>
          answerEditor.edit(questionProjection.dottedName, answer, delayMs)
      ),
    [questionProjection, answerEditor]
  )
}
