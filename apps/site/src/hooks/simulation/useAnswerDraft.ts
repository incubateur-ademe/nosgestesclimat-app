'use client'

import { useAnswerDrafts } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type {
  AnswerDraftView,
  CommitScheduler,
} from '@nosgestesclimat/simulator'
import { useEffect, useMemo } from 'react'

interface QuestionCommitScheduler extends CommitScheduler {
  flush: () => void
  setCommit: (commit: (name: DottedName) => void) => void
}

function createCommitScheduler(question: DottedName): QuestionCommitScheduler {
  let timeout: ReturnType<typeof setTimeout> | null = null
  let onCommit: ((name: DottedName) => void) | null = null

  const flush = () => {
    if (timeout === null) return
    clearTimeout(timeout)
    timeout = null
    onCommit?.(question)
  }

  const schedule = (delayMs: number) => {
    if (timeout !== null) clearTimeout(timeout)
    timeout = setTimeout(flush, delayMs)
  }

  const setCommit = (commit: (name: DottedName) => void) => {
    onCommit = commit
  }

  return { schedule, flush, setCommit }
}

/** Binding: the interactive answer draft state and live bounds with debounced commits flushed on unmount. */
export default function useAnswerDraft(
  question: DottedName
): AnswerDraftView | undefined {
  const answerDrafts = useAnswerDrafts()
  const scheduler = useMemo(() => createCommitScheduler(question), [question])

  useEffect(() => {
    scheduler.setCommit(answerDrafts.commitDraft)
  }, [scheduler, answerDrafts])

  useEffect(() => () => scheduler.flush(), [scheduler])

  return useMemo(
    () => answerDrafts.getAnswerDraft(question, scheduler),
    [answerDrafts, question, scheduler]
  )
}
