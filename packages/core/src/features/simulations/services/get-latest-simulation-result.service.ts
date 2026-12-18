import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import { findSimulationComputation } from '../../simulation-computation/repositories/simulation-computations.repository.ts'
import { migrateSimulationIfNeeded } from '../helpers/migrate-simulation.ts'
import { findCompletedSimulations } from '../repository/simulation.repository.ts'
import {
  createGetSimulationFootprintDetails,
  type GetSimulationFootprintDetailsDeps,
} from './get-simulation-footprint-details.service.ts'
import {
  findSimulationResultGroup,
  type SimulationResult,
  type Tendency,
} from './get-simulation-result.service.ts'
import { createResolveComputedResults } from './resolve-computed-results.service.ts'

export type GetLatestSimulationResultDeps = GetSimulationFootprintDetailsDeps

export type GetLatestSimulationResult = ReturnType<
  typeof createGetLatestSimulationResult
>

export function createGetLatestSimulationResult(
  deps: GetLatestSimulationResultDeps
) {
  const resolveComputedResults = createResolveComputedResults({
    logger: deps.logger,
    useRuleEvaluations: false,
  })
  const getSimulationFootprintDetails =
    createGetSimulationFootprintDetails(deps)

  /**
   * Returns the user's latest completed simulation with its `computedResults`
   * resolved from its rule evaluations. With `withTendency`, the previous
   * simulation is resolved too; the tendency compares the two `carbone.bilan` values.
   */
  return async function getLatestSimulationResult({
    userId,
    withTendency,
    locale,
  }: {
    userId: string
    withTendency: boolean
    locale: ISOSupportedLanguage
  }): Promise<SimulationResult | null> {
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

    const [group, footprintSources, computation] = await Promise.all([
      findSimulationResultGroup(simulation),
      getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId,
        locale,
      }),
      findSimulationComputation(simulation.id),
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
      computationStatus: computation?.status ?? null,
    }
  }
}

const computeTendency = (
  previousValue: number,
  currentValue: number
): Tendency => {
  return previousValue < currentValue ? 'increase' : 'decrease'
}
