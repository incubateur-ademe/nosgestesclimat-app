'use client'

import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { QuestionState } from '@nosgestesclimat/simulator'
import { createContext, useContext } from 'react'

export interface DraftsStore {
  get: (question: DottedName) => QuestionState | undefined
  set: (question: DottedName, state: QuestionState) => void
  delete: (question: DottedName) => void
  clear: () => void
  subscribe: (listener: () => void) => () => void
}

/** Per-provider store for debounced in-progress answers, separate from simulation state. */
export function createDraftsStore(): DraftsStore {
  const entries = new Map<DottedName, QuestionState>()
  const listeners = new Set<() => void>()
  const emit = () => {
    for (const listener of listeners) listener()
  }

  return {
    get: (question) => entries.get(question),
    set: (question, state) => {
      entries.set(question, state)
      emit()
    },
    delete: (question) => {
      if (entries.delete(question)) emit()
    },
    clear: () => {
      if (entries.size === 0) return
      entries.clear()
      emit()
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export const DraftsContext = createContext<DraftsStore | undefined>(undefined)

export function useDraftsStore(): DraftsStore {
  const store = useContext(DraftsContext)
  if (!store) {
    throw new Error('useDraftsStore must be used within an EngineProvider')
  }
  return store
}
