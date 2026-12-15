'use client'

import {
  useAnswerDrafts,
  useSimulator,
} from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  getAnswerDraftView,
  type AnswerDraftView,
} from '@nosgestesclimat/simulator'
import { useEffect, useMemo } from 'react'

/** Binding: the interactive answer draft state and live bounds, flushing pending commits on unmount. */
export default function useAnswerDraft(
  question: DottedName
): AnswerDraftView | undefined {
  const simulator = useSimulator()
  const answerDrafts = useAnswerDrafts()

  useEffect(
    () => () => answerDrafts.flush(),
    // Flushing on every draft update would commit mid-typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [question]
  )

  return useMemo(
    () =>
      getAnswerDraftView(
        simulator,
        answerDrafts.draft,
        question,
        (answer, delayMs) => answerDrafts.edit(question, answer, delayMs)
      ),
    [simulator, answerDrafts, question]
  )
}
