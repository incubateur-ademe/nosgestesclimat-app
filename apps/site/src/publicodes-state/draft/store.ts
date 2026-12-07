import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer, AnswerKind } from '@nosgestesclimat/simulator'

/** What the person sees while answering: an answer, or a withdrawal. */
export type Draft = Answer | 'clear'

export interface DraftEntry {
  kind: AnswerKind
  value: Draft
}

const entries = new Map<DottedName, DraftEntry>()
const listeners = new Set<() => void>()
const emit = () => {
  for (const listener of listeners) listener()
}

/** The staged answers, one per question, outside React so leaving commits them. */
export const draftStore = {
  get: (question: DottedName): DraftEntry | undefined => entries.get(question),
  set: (question: DottedName, entry: DraftEntry) => {
    entries.set(question, entry)
    emit()
  },
  delete: (question: DottedName) => {
    if (entries.delete(question)) emit()
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
