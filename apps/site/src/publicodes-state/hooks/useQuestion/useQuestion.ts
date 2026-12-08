'use client'

import { useDebounce } from '@/utils/debounce'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  setNone,
  setPart,
  type QuestionState,
  type Simulator,
} from '@nosgestesclimat/simulator'
import { useMemo, useSyncExternalStore } from 'react'
import { useDraftsStore } from '../../providers/engineProvider/drafts'
import useSimulator from '../useSimulator/useSimulator'

type RuleInfo = Omit<ReturnType<Simulator['getQuestion']>, 'kind' | 'state'>

interface CommonQuestion extends RuleInfo {
  clearAnswer: () => void
}

/** Everything a question component needs: rule info plus typed state and handlers for its kind. */
export type QuestionView =
  | (CommonQuestion & {
      kind: 'boolean'
      answer: boolean | undefined
      onChange: (value: boolean | undefined) => void
    })
  | (CommonQuestion & {
      kind: 'number'
      answer: number | undefined
      onChange: (value: number | undefined) => void
    })
  | (CommonQuestion & {
      kind: 'choices'
      answer: string | number | undefined
      onChange: (value: string | number | undefined) => void
    })
  | (CommonQuestion & {
      kind: 'selectMosaic'
      none: boolean
      parts: Partial<Record<DottedName, boolean>>
      onPartChange: (part: DottedName, value: boolean | undefined) => void
      onNoneChange: (selected: boolean) => void
    })
  | (CommonQuestion & {
      kind: 'numberMosaic'
      none: boolean
      parts: Partial<Record<DottedName, number>>
      onPartChange: (part: DottedName, value: number | undefined) => void
      onNoneChange: (selected: boolean) => void
    })
  | (CommonQuestion & {
      kind: 'notQuestion' | undefined
    })

/** Binding: the question's rule info, current answer (including debounced edits), and handlers. */
export default function useQuestion(question: DottedName): QuestionView {
  const simulator = useSimulator()
  const drafts = useDraftsStore()
  const draft = useSyncExternalStore(
    drafts.subscribe,
    () => drafts.get(question),
    () => undefined
  )

  const projection = useMemo(
    () => simulator.getQuestion(question),
    [simulator, question]
  )
  const { kind, state: committedState, ...ruleInfo } = projection
  const children = ruleInfo.questionsOfMosaicFromParent
  const state = draft ?? committedState

  const answerLater = useDebounce(
    (value: QuestionState) => {
      // Skip if a clear, suggestion, or simulation change wiped this draft meanwhile.
      if (drafts.get(question) !== value) return
      simulator.answerQuestion(question, value)
    },
    kind === 'number' ? 300 : kind === 'numberMosaic' ? 800 : 0
  )

  const stageAndAnswer = (value: QuestionState) => {
    drafts.set(question, value)
    if (kind === 'number' || kind === 'numberMosaic') {
      answerLater(value)
    } else {
      simulator.answerQuestion(question, value)
    }
  }

  const clearAnswer = () => {
    drafts.delete(question)
    simulator.clearAnswer(question)
  }

  const common: CommonQuestion = { ...ruleInfo, clearAnswer }

  if (!state) {
    return { ...common, kind: 'notQuestion' }
  }

  switch (state.kind) {
    case 'boolean':
      return {
        ...common,
        kind: 'boolean',
        answer: state.value,
        onChange: (value) => stageAndAnswer({ kind: 'boolean', value }),
      }
    case 'number':
      return {
        ...common,
        kind: 'number',
        answer: state.value,
        onChange: (value) => stageAndAnswer({ kind: 'number', value }),
      }
    case 'choices':
      return {
        ...common,
        kind: 'choices',
        answer: state.value,
        onChange: (value) => stageAndAnswer({ kind: 'choices', value }),
      }
    case 'selectMosaic':
      return {
        ...common,
        kind: 'selectMosaic',
        none: state.none,
        parts: state.parts,
        onPartChange: (part, value) =>
          stageAndAnswer(setPart('selectMosaic', state, children, part, value)),
        onNoneChange: (selected) =>
          stageAndAnswer(setNone('selectMosaic', selected)),
      }
    case 'numberMosaic':
      return {
        ...common,
        kind: 'numberMosaic',
        none: state.none,
        parts: state.parts,
        onPartChange: (part, value) =>
          stageAndAnswer(setPart('numberMosaic', state, children, part, value)),
        onNoneChange: (selected) =>
          stageAndAnswer(setNone('numberMosaic', selected)),
      }
  }
}
