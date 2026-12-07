'use client'

import { useDebounce } from '@/utils/debounce'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer } from '@nosgestesclimat/simulator'
import { useSyncExternalStore } from 'react'
import { applyDraft } from '../../draft/commit'
import { draftFromSituation } from '../../draft/reconstruct'
import { draftStore, type Draft } from '../../draft/store'
import {
  EMPTY_SITUATION,
  useOptionalSimulation,
} from '../useCurrentSimulation/useCurrentSimulation'
import useRule from '../useRule/useRule'
import useSimulationWrites from '../useSimulationWrites/useSimulationWrites'

/** A question's state: its rule, its staged draft, and the way to commit it. */
export default function useQuestion(question: DottedName) {
  const rule = useRule(question)
  const writes = useSimulationWrites()
  const entry = useSyncExternalStore(
    draftStore.subscribe,
    () => draftStore.get(question),
    () => undefined
  )

  const kind = rule.kind !== 'notQuestion' ? rule.kind : undefined
  const situation = useOptionalSimulation()?.situation ?? EMPTY_SITUATION
  // With nothing staged, the draft is the committed answer read back: the base
  // the next edit builds on, so edits accumulate instead of restarting.
  const draft =
    entry?.value ??
    (kind
      ? draftFromSituation(
          kind,
          situation,
          question,
          rule.questionsOfMosaicFromParent
        )
      : undefined)

  const commitNow = (value: Draft) => {
    if (kind) applyDraft(question, { kind, value }, writes)
  }
  // Typing commits shortly after it settles; discrete answers commit at once.
  const commitLater = useDebounce(
    commitNow,
    kind === 'number' ? 300 : kind === 'numberMosaic' ? 800 : 0
  )

  const setDraft = (value: Draft) => {
    if (!kind) return
    draftStore.set(question, { kind, value })
    commitLater(value)
  }

  return {
    rule,
    draft,
    setDraft,
    commitNow,
    answer: (answer: Answer) => commitNow(answer),
    clear: () => commitNow('clear'),
  }
}
