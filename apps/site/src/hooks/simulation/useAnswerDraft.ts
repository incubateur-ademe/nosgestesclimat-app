'use client'

import useQuestion from '@/hooks/simulation/useQuestion'
import { useAnswerEditor } from '@/providers/form/FormFlowProvider'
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
  const questionProjection = useQuestion(question)
  const answerEditor = useAnswerEditor()

  useEffect(
    () => () => answerEditor.flush(),
    // Flushing on every draft update would commit mid-typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [question]
  )

  return useMemo(
    () =>
      getAnswerDraftView(
        questionProjection,
        answerEditor.draft,
        (answer, delayMs) =>
          answerEditor.edit(questionProjection.dottedName, answer, delayMs)
      ),
    [questionProjection, answerEditor]
  )
}
