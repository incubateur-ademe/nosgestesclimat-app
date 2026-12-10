'use client'

import _logger from '@/logger/logger.browser'
import {
  EMPTY_FOLDED_STEPS,
  EMPTY_SITUATION,
  useOptionalSimulation,
} from '@/publicodes-state/hooks/useCurrentSimulation/useCurrentSimulation'
import useUser from '@/publicodes-state/hooks/useUser/useUser'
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
import { useCallback, useMemo, useState, type PropsWithChildren } from 'react'
import { AnswerDraftsContext, SimulatorContext } from './context'

const logger = _logger.child({ scope: 'site.engine.simulator' })

interface Props {
  rules: Partial<NGCRules>
  root?: DottedName
  initialSituation?: Situation
}

export default function EngineProvider({
  rules,
  root = 'bilan',
  children,
  initialSituation,
}: PropsWithChildren<Props>) {
  // Falls back to an empty situation on routes without an active simulation.
  const simulation = useOptionalSimulation()
  const { setSimulation } = useUser()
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
    [setSimulation]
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
    <SimulatorContext.Provider value={simulator}>
      <AnswerDraftsContext.Provider value={answerDrafts}>
        {children}
      </AnswerDraftsContext.Provider>
    </SimulatorContext.Provider>
  )
}
