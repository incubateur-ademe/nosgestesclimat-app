import { getSimulationFootprintDetails } from '../../footprint-sources/services/get-simulation-footprint-details.service.ts'
import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import type { Logger } from '../../logger/index.ts'
import { migrateSimulationIfNeeded } from '../helpers/migrate-simulation.ts'
import { findCompletedSimulations } from '../repository/simulation.repository.ts'
import {
  findSimulationResultGroup,
  type SimulationResult,
  type Tendency,
} from './get-simulation-result.service.ts'
import { createResolveComputedResults } from './resolve-computed-results.service.ts'

/**
 * Returns the user's latest completed simulation with its `computedResults`
 * resolved from its rule evaluations. With `withTendency`, the previous
 * simulation is resolved too; the tendency compares the two `carbone.bilan` values.
 */
export const getLatestSimulationResult = async ({
  userId,
  withTendency,
  locale,
  logger,
}: {
  userId: string
  withTendency: boolean
  locale: ISOSupportedLanguage
  logger: Logger
}): Promise<SimulationResult | null> => {
  const resolveComputedResults = createResolveComputedResults({
    logger,
    useRuleEvaluations: false,
  })

  const limit = withTendency ? 2 : 1
  const rawSimulations = await findCompletedSimulations({ userId, limit })
  if (rawSimulations.length === 0) return null

  const [simulation, previousSimulation = null] = await Promise.all(
    rawSimulations.map(async (rawSimulation) => {
      const migrated = migrateSimulationIfNeeded(rawSimulation)
      return {
        ...migrated,
        computedResults: await resolveComputedResults(migrated),
      }
    })
  )

  const [group, footprintSources] = await Promise.all([
    findSimulationResultGroup(simulation),
    getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId,
      locale,
    }),
  ])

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
    footprintSources,
  }
}

const computeTendency = (
  previousValue: number,
  currentValue: number
): Tendency => {
  return previousValue < currentValue ? 'increase' : 'decrease'
}
