import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { QuestionState, StateKind } from '@nosgestesclimat/simulator'

export interface QuestionEntry {
  kind: StateKind
  value: QuestionState
}

const entries = new Map<DottedName, QuestionEntry>()
const listeners = new Set<() => void>()
const emit = () => {
  for (const listener of listeners) listener()
}

/** The staged form states, one per question, outside React so reads stay shared. */
export const questionStore = {
  get: (question: DottedName): QuestionEntry | undefined =>
    entries.get(question),
  set: (question: DottedName, entry: QuestionEntry) => {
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
