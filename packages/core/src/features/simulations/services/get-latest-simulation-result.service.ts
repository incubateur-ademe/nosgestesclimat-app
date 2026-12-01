import type { Logger } from '../../logger/index.ts'
import { findCompletedSimulations } from '../repository/simulation.repository.ts'
import {
  findSimulationResultGroup,
  type SimulationResult,
  type Tendency,
} from './get-simulation-result.service.ts'
import { createReadSimulations } from './read-simulations.service.ts'

/**
 * Returns the user's latest completed simulation as the read step serves it.
 * When `withTendency` is set, the previous simulation is read as well and the
 * tendency compares the two served `carbone.bilan` values.
 */
export const getLatestSimulationResult = async ({
  userId,
  withTendency,
  logger,
}: {
  userId: string
  withTendency: boolean
  logger: Logger
}): Promise<SimulationResult | null> => {
  const readSimulations = createReadSimulations({ logger })

  const limit = withTendency ? 2 : 1
  const loaded = await findCompletedSimulations({ userId, limit })
  if (loaded.length === 0) return null

  const [simulation, previousSimulation = null] = await readSimulations(loaded)

  const group = await findSimulationResultGroup(simulation)

  const tendency =
    withTendency && previousSimulation
      ? computeTendency(
          previousSimulation.computedResults.carbone.bilan,
          simulation.computedResults.carbone.bilan
        )
      : null

  return {
    simulation,
    group,
    tendency,
  }
}

const computeTendency = (
  previousValue: number,
  currentValue: number
): Tendency => {
  return previousValue < currentValue ? 'increase' : 'decrease'
}
