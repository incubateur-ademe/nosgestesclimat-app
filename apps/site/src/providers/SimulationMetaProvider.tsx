'use client'

import type { Simulation } from '@/helpers/server/model/simulations'
import { invariant } from '@nosgestesclimat/core/lib/invariant'
import {
  createContext,
  useContext,
  useMemo,
  type PropsWithChildren,
} from 'react'

export type SimulationMeta = Pick<Simulation, 'id' | 'model'>

const SimulationMetaContext = createContext<SimulationMeta | undefined>(
  undefined
)

export function SimulationMetaProvider({
  id,
  model,
  children,
}: PropsWithChildren<SimulationMeta>) {
  const value = useMemo(() => ({ id, model }), [id, model])

  return (
    <SimulationMetaContext.Provider value={value}>
      {children}
    </SimulationMetaContext.Provider>
  )
}

export function useOptionalSimulationMeta(): SimulationMeta | undefined {
  return useContext(SimulationMetaContext)
}

export function useSimulationMeta(): SimulationMeta {
  const meta = useOptionalSimulationMeta()
  invariant(
    meta,
    'useSimulationMeta() requires a SimulationMetaProvider in the simulator flow.'
  )
  return meta
}
