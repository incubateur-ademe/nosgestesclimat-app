'use client'

import type { Simulation } from '@/helpers/server/model/simulations'
import _logger from '@/logger/logger.browser'
import {
  EMPTY_FOLDED_STEPS,
  EMPTY_SITUATION,
} from '@/publicodes-state/hooks/useCurrentSimulation/useCurrentSimulation'
import type { Situation } from '@/publicodes-state/types'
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
import { type PropsWithChildren, useCallback, useMemo, useState } from 'react'
import {
  AnswerDraftsContext,
  SimulationContext,
  SimulatorContext,
} from './context'

const logger = _logger.child({ scope: 'site.engine.simulator' })

interface Props {
  rules: Partial<NGCRules>
  root?: DottedName
  /** Persisted simulation seeded from the server. Absent on routes without an active simulation. */
  simulation?: Simulation
  initialSituation?: Situation
}

export default function EngineProvider({
  rules,
  root = 'bilan',
  children,
  simulation: serverSimulation,
  initialSituation,
}: PropsWithChildren<Props>) {
  const [simulation, setSimulation] = useState(serverSimulation)
  const situation = initialSituation ?? simulation?.situation ?? EMPTY_SITUATION
  const foldedSteps = simulation?.foldedSteps ?? EMPTY_FOLDED_STEPS
  const status = simulation?.status ?? 'not_started'
  const [drafts, setDrafts] = useState<AnswerDraftMap>({})

  const model = useMemo(
    () => (isServerSide() ? undefined : createModel({ rules, root, logger })),
    [rules, root]
  )

  const setState = useCallback(
    (updater: (prev: SimulationState) => SimulationState) => {
      setSimulation((prev) => {
        if (!prev) return prev
        const next = updater({
          situation: prev.situation,
          foldedSteps: prev.foldedSteps,
          status: prev.status,
        })
        return {
          ...prev,
          situation: next.situation,
          foldedSteps: next.foldedSteps,
          status: next.status,
        }
      })
    },
    []
  )

  const simulator = useMemo<Simulator | undefined>(
    () =>
      model &&
      createSimulator({
        model,
        state: { situation, foldedSteps, status },
        setState,
      }),
    [model, situation, foldedSteps, status, setState]
  )

  const answerDrafts = useMemo<AnswerDrafts | undefined>(
    () =>
      simulator &&
      createAnswerDrafts({
        simulator,
        drafts,
        setDrafts,
      }),
    [simulator, drafts, setDrafts]
  )

  return (
    <SimulationContext.Provider value={simulation}>
      <SimulatorContext.Provider value={simulator}>
        <AnswerDraftsContext.Provider value={answerDrafts}>
          {children}
        </AnswerDraftsContext.Provider>
      </SimulatorContext.Provider>
    </SimulationContext.Provider>
  )
}
