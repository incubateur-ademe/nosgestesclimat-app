'use client'

import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { AnswerView, CommitScheduler } from '@nosgestesclimat/simulator'
import { useEffect, useMemo } from 'react'
import { useAnswerDrafts } from '../../providers/simulatorProvider/provider'

interface QuestionCommitScheduler extends CommitScheduler {
  flush: () => void
  setCommit: (commit: (name: DottedName) => void) => void
}

function createCommitScheduler(question: DottedName): QuestionCommitScheduler {
  let timeout: ReturnType<typeof setTimeout> | null = null
  let onCommit: ((name: DottedName) => void) | null = null

  const cancel = () => {
    if (timeout !== null) {
      clearTimeout(timeout)
      timeout = null
    }
  }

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

  return { schedule, cancel, flush, setCommit }
}

/** Binding: the interactive answer state and live bounds with debounced commits flushed on unmount. */
export default function useAnswer(
  question: DottedName
): AnswerView | undefined {
  const answerDrafts = useAnswerDrafts()
  const scheduler = useMemo(() => createCommitScheduler(question), [question])

  useEffect(() => {
    scheduler.setCommit(answerDrafts.commitDraft)
  }, [scheduler, answerDrafts])

  useEffect(() => () => scheduler.flush(), [scheduler])

  return useMemo(
    () => answerDrafts.getAnswer(question, scheduler),
    [answerDrafts, question, scheduler]
  )
}
