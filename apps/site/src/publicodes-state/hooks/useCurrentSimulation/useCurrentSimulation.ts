'use client'

import type { Simulation } from '@/helpers/server/model/simulations'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useContext } from 'react'
import { SimulationContext } from '../../providers/engineProvider/context'
import type { Situation } from '../../types'

/**
 * Stable fallbacks for callers that read a field of a possibly-absent
 * simulation. Inlining `?? {}` would mint a new object on every render and
 * invalidate every memo and effect that depends on these.
 */
export const EMPTY_SITUATION: Situation = {}
export const EMPTY_FOLDED_STEPS: DottedName[] = []

/**
 * The current simulation, or `undefined` when the user has not taken the test
 * yet. Use this anywhere a visitor may legitimately have no simulation — which
 * is everywhere except the simulator flow.
 */
export function useOptionalSimulation(): Simulation | undefined {
  return useContext(SimulationContext)
}

/**
 * The current simulation, guaranteed.
 *
 * Only legal inside the simulator flow, where the usere is redirected when there is no
 * persisted simulation. Anywhere else, use `useOptionalSimulation()`.
 */
export default function useCurrentSimulation(): Simulation {
  const simulation = useOptionalSimulation()

  if (!simulation) {
    throw new Error(
      'useCurrentSimulation() requires a persisted simulation. Use useOptionalSimulation() outside the simulator flow.'
    )
  }

  return simulation
}
