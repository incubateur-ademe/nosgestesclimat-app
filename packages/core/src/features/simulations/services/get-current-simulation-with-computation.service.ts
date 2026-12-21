import { findSimulationComputation } from '../../simulation-computation/repositories/simulation-computations.repository.ts'
import type { SimulationComputationStatus } from '../../simulation-computation/types/computation.ts'
import { isSimulationCompleted } from '../helpers/simulation-guards.ts'
import type { Simulation } from '../types/simulation.ts'
import { getCurrentSimulation } from './get-current-simulation.service.ts'

export interface CurrentSimulationWithComputation {
  simulation: Simulation
  computationStatus: SimulationComputationStatus | null
}

/** Returns the user's current simulation and its computation status when completed, or `null` when absent. */
export async function getCurrentSimulationWithComputation({
  userId,
}: {
  userId: string
}): Promise<CurrentSimulationWithComputation | null> {
  const simulation = await getCurrentSimulation({ userId })
  if (!simulation) return null
  if (!isSimulationCompleted(simulation)) {
    return { simulation, computationStatus: null }
  }

  const computation = await findSimulationComputation(simulation.id)
  return { simulation, computationStatus: computation?.status ?? null }
}
