import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer, AnswerKind } from '@nosgestesclimat/simulator'
import { draftStore, type DraftEntry } from './store'

interface Writes {
  answerQuestions: (answers: Partial<Record<DottedName, Answer>>) => void
  clearAnswer: (question: DottedName, kind: AnswerKind) => void
}

/** Applies a staged draft and forgets it. */
export function applyDraft(
  question: DottedName,
  entry: DraftEntry,
  writes: Writes
) {
  if (entry.value === 'clear') writes.clearAnswer(question, entry.kind)
  else writes.answerQuestions({ [question]: entry.value })
  draftStore.delete(question)
}
