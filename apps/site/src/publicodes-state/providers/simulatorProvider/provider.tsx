'use client'

import _logger from '@/logger/logger.browser'
import { isServerSide } from '@/utils/nextjs/isServerSide'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import {
  createAnswerDrafts,
  createModel,
  createSimulator,
  type AnswerDraftMap,
  type AnswerDrafts,
  type SimulationState,
  type Simulator,
} from '@nosgestesclimat/simulator'
import { notFound } from 'next/navigation'
import { type PropsWithChildren, useMemo, useState } from 'react'
import { AnswerDraftsContext, SimulatorContext } from './context'

const logger = _logger.child({ scope: 'site.engine.simulator' })

interface Props {
  rules: Partial<NGCRules>
  root?: DottedName
  initialState?: Partial<SimulationState>
}

export default function SimulatorProvider({
  rules,
  root = 'bilan',
  initialState,
  children,
}: PropsWithChildren<Props>) {
  const [state, setState] = useState<SimulationState>(() => ({
    situation: initialState?.situation ?? {},
    foldedSteps: initialState?.foldedSteps ?? [],
    status: initialState?.status ?? 'not_started',
  }))
  const [drafts, setDrafts] = useState<AnswerDraftMap>({})

  const model = useMemo(
    () => (isServerSide() ? undefined : createModel({ rules, root, logger })),
    [rules, root]
  )

  const simulator = useMemo<Simulator | undefined>(
    () =>
      model &&
      createSimulator({
        model,
        state,
        setState,
      }),
    [model, state]
  )

  const answerDrafts = useMemo<AnswerDrafts | undefined>(
    () =>
      simulator &&
      createAnswerDrafts({
        simulator,
        drafts,
        setDrafts,
      }),
    [simulator, drafts]
  )

  if (simulator && !simulator.hasRule(root)) {
    notFound()
  }

  return (
    <SimulatorContext.Provider value={simulator}>
      <AnswerDraftsContext.Provider value={answerDrafts}>
        {children}
      </AnswerDraftsContext.Provider>
    </SimulatorContext.Provider>
  )
}
