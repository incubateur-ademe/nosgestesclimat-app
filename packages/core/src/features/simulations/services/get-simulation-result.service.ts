import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import { findManyGroupsBySimulationId } from '../../groups/repositories/group.repository.ts'
import type { Group } from '../../groups/types/group.ts'
import { findManyPollSummariesBySimulationId } from '../../polls/repositories/poll.repository.ts'
import type { PollSummary } from '../../polls/types/poll.ts'
import { findSimulationComputation } from '../../simulation-computation/repositories/simulation-computations.repository.ts'
import type { SimulationComputationStatus } from '../../simulation-computation/types/computation.ts'
import { migrateSimulationIfNeeded } from '../helpers/migrate-simulation.ts'
import { findSimulationById } from '../repository/simulation.repository.ts'
import type { FootprintSources } from '../types/footprint-source.ts'
import type { Simulation } from '../types/simulation.ts'
import {
  createGetSimulationFootprintDetails,
  type GetSimulationFootprintDetailsDeps,
} from './get-simulation-footprint-details.service.ts'

export type Tendency = 'increase' | 'decrease'

export type SimulationResultGroupInfo =
  { type: 'group'; value: Group } | { type: 'poll'; value: PollSummary }

export interface SimulationResult {
  simulation: Simulation
  group: SimulationResultGroupInfo | null
  tendency: Tendency | null
  /** The simulation's footprint details, `null` when it has no evaluations */
  footprintSources: FootprintSources | null
  /** Status of the server-side computation job, `null` when no job exists */
  computationStatus: SimulationComputationStatus | null
}

export type GetSimulationResultDeps = GetSimulationFootprintDetailsDeps

export type GetSimulationResult = ReturnType<typeof createGetSimulationResult>

export function createGetSimulationResult(deps: GetSimulationResultDeps) {
  const getSimulationFootprintDetails =
    createGetSimulationFootprintDetails(deps)

  return async function getSimulationResult({
    id,
    userId,
    locale,
  }: {
    id: string
    userId: string
    locale: ISOSupportedLanguage
  }): Promise<SimulationResult | null> {
    const simulation = await findSimulationById({ id, userId })
    if (!simulation) return null

    const migratedSimulation = migrateSimulationIfNeeded(simulation)
    const [group, footprintSources, computation] = await Promise.all([
      findSimulationResultGroup(migratedSimulation),
      getSimulationFootprintDetails({
        simulationId: migratedSimulation.id,
        userId,
        locale,
      }),
      findSimulationComputation(migratedSimulation.id),
    ])

    return {
      simulation: migratedSimulation,
      group,
      tendency: null,
      footprintSources,
      computationStatus: computation?.status ?? null,
    }
  }
}

/**
 * Resolves the group or poll a simulation belongs to, if any. Shared by
 * `getSimulationResult` and `getLatestSimulationResult`.
 */
export const findSimulationResultGroup = async (
  simulation: Pick<Simulation, 'id'>
): Promise<SimulationResultGroupInfo | null> => {
  // Most recent poll this simulation participated in
  const [poll] = await findManyPollSummariesBySimulationId({
    simulationId: simulation.id,
  })

  if (poll) {
    return { type: 'poll', value: poll }
  }

  // Most recent group this simulation participated in
  const [group] = await findManyGroupsBySimulationId({
    simulationId: simulation.id,
  })

  if (group) {
    return { type: 'group', value: group }
  }

  return null
}
