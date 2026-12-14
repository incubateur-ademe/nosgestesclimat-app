import { SimulatorContext } from '@/publicodes-state/providers/simulatorProvider/context'
import type { Simulator } from '@nosgestesclimat/simulator'
import { useContext } from 'react'

/** The simulator the SimulatorProvider loaded. Throws when it is absent. */
export default function useSimulator(): Simulator {
  const simulator = useContext(SimulatorContext)
  if (!simulator) {
    throw new Error(
      'useSimulator() requires a loaded simulator. Use useOptionalSimulator() where it may be absent, e.g. during server rendering.'
    )
  }
  return simulator
}

/** The simulator, or undefined during server rendering. */
export function useOptionalSimulator(): Simulator | undefined {
  return useContext(SimulatorContext)
}
