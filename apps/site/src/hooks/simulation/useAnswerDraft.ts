'use client'

import { useAnswerDrafts } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { AnswerDraftView } from '@nosgestesclimat/simulator'
import { useEffect, useMemo } from 'react'

/** Binding: the interactive answer draft state and live bounds, flushing pending commits on unmount. */
export default function useAnswerDraft(
  question: DottedName
): AnswerDraftView | undefined {
  const answerDrafts = useAnswerDrafts()

  useEffect(
    () => () => answerDrafts.flushDraft(question),
    // Flushing on every drafts update would commit mid-typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [question]
  )

  return useMemo(
    () => answerDrafts.getAnswerDraft(question),
    [answerDrafts, question]
  )
}
