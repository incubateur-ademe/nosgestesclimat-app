'use client'

import { useDebounce } from '@/utils/debounce'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  setNone,
  setPart,
  type QuestionState,
} from '@nosgestesclimat/simulator'
import { useSyncExternalStore } from 'react'
import { questionStore } from '../../questionState/store'
import useSimulationWrites from '../useSimulationWrites/useSimulationWrites'
import useSimulator from '../useSimulator/useSimulator'

interface Common {
  clear: () => void
  commitNow: () => void
}

/** The operations the current kind of question allows, on its form state. */
export type QuestionOps =
  | (Common & {
      kind: 'boolean'
      value: boolean | undefined
      setValue: (value: boolean | undefined) => void
    })
  | (Common & {
      kind: 'number'
      value: number | undefined
      setValue: (value: number | undefined) => void
    })
  | (Common & {
      kind: 'choices'
      value: string | number | undefined
      setValue: (value: string | number | undefined) => void
    })
  | (Common & {
      kind: 'selectMosaic'
      none: boolean
      parts: Partial<Record<DottedName, boolean>>
      setValue: (part: DottedName, value: boolean | undefined) => void
      selectNone: () => void
      clearNone: () => void
    })
  | (Common & {
      kind: 'numberMosaic'
      none: boolean
      parts: Partial<Record<DottedName, number>>
      setValue: (part: DottedName, value: number | undefined) => void
      selectNone: () => void
      clearNone: () => void
    })

/** Binding: the question's rule and the typed operations on its form state. */
export default function useQuestion(question: DottedName) {
  const simulator = useSimulator()
  const writes = useSimulationWrites()
  const entry = useSyncExternalStore(
    questionStore.subscribe,
    () => questionStore.get(question),
    () => undefined
  )

  const rule = simulator.question(question)
  const children = rule.questionsOfMosaicFromParent
  const state = entry?.value ?? rule.state

  const commit = (value: QuestionState) => {
    writes.commit(question, value)
    questionStore.delete(question)
  }
  const commitLater = useDebounce(
    commit,
    rule.kind === 'number' ? 300 : rule.kind === 'numberMosaic' ? 800 : 0
  )

  const set = (value: QuestionState) => {
    if (!rule.kind || rule.kind === 'notQuestion') return
    questionStore.set(question, { kind: rule.kind, value })
    commitLater(value)
  }

  const common: Common = {
    clear: () => {
      if (!rule.kind || rule.kind === 'notQuestion') return
      writes.clear(question, rule.kind)
      questionStore.delete(question)
    },
    commitNow: () => state && commit(state),
  }

  const ops: QuestionOps | undefined = !state
    ? undefined
    : state.kind === 'selectMosaic'
      ? {
          ...common,
          kind: state.kind,
          none: state.none,
          parts: state.parts,
          setValue: (part: DottedName, value: boolean | undefined) =>
            set(setPart('selectMosaic', state, children, part, value)),
          selectNone: () => set(setNone('selectMosaic', true)),
          clearNone: () => set(setNone('selectMosaic', false)),
        }
      : state.kind === 'numberMosaic'
        ? {
            ...common,
            kind: state.kind,
            none: state.none,
            parts: state.parts,
            setValue: (part: DottedName, value: number | undefined) =>
              set(setPart('numberMosaic', state, children, part, value)),
            selectNone: () => set(setNone('numberMosaic', true)),
            clearNone: () => set(setNone('numberMosaic', false)),
          }
        : state.kind === 'boolean'
          ? {
              ...common,
              kind: state.kind,
              value: state.value,
              setValue: (value: boolean | undefined) =>
                set({ ...state, value }),
            }
          : state.kind === 'number'
            ? {
                ...common,
                kind: state.kind,
                value: state.value,
                setValue: (value: number | undefined) =>
                  set({ ...state, value }),
              }
            : {
                ...common,
                kind: state.kind,
                value: state.value,
                setValue: (value: string | number | undefined) =>
                  set({ ...state, value }),
              }

  return { rule, ops }
}
