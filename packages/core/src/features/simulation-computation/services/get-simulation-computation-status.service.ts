import { findSimulationById } from '../../simulations/repository/simulation.repository.ts'
import {
  findLastFinishedSimulationByUserId,
  findSimulationComputation,
  type LastFinishedSimulation,
} from '../repositories/simulation-computations.repository.ts'
import type { SimulationComputationStatus } from '../types/computation.ts'

/** Returns the computation status for a simulation owned by `userId`, or `null` when absent. */
export async function getSimulationComputationStatus({
  simulationId,
  userId,
}: {
  simulationId: string
  userId: string
}): Promise<SimulationComputationStatus | null> {
  const simulation = await findSimulationById({ id: simulationId, userId })
  if (!simulation) return null
  const computation = await findSimulationComputation(simulationId)
  return computation?.status ?? null
}

/** Returns the user's latest completed simulation id and computation status, if any. */
export async function getLatestSimulationComputation({
  userId,
}: {
  userId: string
}): Promise<LastFinishedSimulation | undefined> {
  return findLastFinishedSimulationByUserId(userId)
}
