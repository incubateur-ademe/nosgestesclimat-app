'use client'

import { useDebounce } from '@/utils/debounce'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  getCommitDelay,
  setChild,
  setNone,
  type Answer,
  type Simulator,
} from '@nosgestesclimat/simulator'
import { useEffect, useMemo } from 'react'
import useSimulator from '../useSimulator/useSimulator'

type RuleInfo = Omit<ReturnType<Simulator['getRule']>, 'kind' | 'answer'>

interface CommonQuestion extends RuleInfo {
  clearAnswer: () => void
}

/** Everything a question component needs: rule info plus typed answer and handlers for its kind. */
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
      children: Partial<Record<DottedName, boolean>>
      onChildChange: (child: DottedName, value: boolean) => void
      onNoneChange: (selected: boolean) => void
    })
  | (CommonQuestion & {
      kind: 'numberMosaic'
      none: boolean
      children: Partial<Record<DottedName, number>>
      onChildChange: (child: DottedName, value: number | undefined) => void
      onNoneChange: (selected: boolean) => void
    })
  | (CommonQuestion & {
      kind: 'notQuestion' | undefined
    })

/** Binding: the question's rule info, current answer (including drafts), and handlers. */
export default function useQuestion(question: DottedName): QuestionView {
  const simulator = useSimulator()
  const { kind, answer, ...ruleInfo } = useMemo(
    () => simulator.getRule(question),
    [simulator, question]
  )
  const { mosaicChildren } = ruleInfo

  const commitDelay = getCommitDelay(kind)
  const commitLater = useDebounce((targetQuestion: DottedName) => {
    simulator.commitDraft(targetQuestion)
  }, commitDelay)

  useEffect(() => {
    if (commitDelay === 0) return
    return () => commitLater.flush()
  }, [commitDelay, commitLater])

  const answerNow = (value: Answer) => {
    commitLater.cancel()
    simulator.answerQuestion(question, value)
  }

  const stageAndCommit = (value: Answer) => {
    simulator.setDraft(question, value)
    commitLater(question)
  }

  const clearAnswer = () => {
    commitLater.cancel()
    simulator.clearAnswer(question)
  }

  const common: CommonQuestion = { ...ruleInfo, clearAnswer }

  if (!answer) {
    return {
      ...common,
      kind: kind === 'notQuestion' ? 'notQuestion' : undefined,
    }
  }

  switch (answer.kind) {
    case 'boolean':
      return {
        ...common,
        kind: 'boolean',
        answer: answer.value,
        onChange: (value) => answerNow({ kind: 'boolean', value }),
      }
    case 'number':
      return {
        ...common,
        kind: 'number',
        answer: answer.value,
        onChange: (value) => stageAndCommit({ kind: 'number', value }),
      }
    case 'choices':
      return {
        ...common,
        kind: 'choices',
        answer: answer.value,
        onChange: (value) => answerNow({ kind: 'choices', value }),
      }
    case 'selectMosaic':
      return {
        ...common,
        kind: 'selectMosaic',
        none: answer.none,
        children: answer.children,
        onChildChange: (child, value) =>
          answerNow(setChild(answer, mosaicChildren, child, value)),
        onNoneChange: (selected) =>
          answerNow(setNone('selectMosaic', selected)),
      }
    case 'numberMosaic':
      return {
        ...common,
        kind: 'numberMosaic',
        none: answer.none,
        children: answer.children,
        onChildChange: (child, value) =>
          stageAndCommit(setChild(answer, mosaicChildren, child, value)),
        onNoneChange: (selected) =>
          answerNow(setNone('numberMosaic', selected)),
      }
  }
}
