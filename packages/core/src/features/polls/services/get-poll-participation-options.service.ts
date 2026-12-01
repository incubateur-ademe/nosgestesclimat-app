import type { Logger } from '../../logger/index.ts'
import { getSimulationMode } from '../../simulations/helpers/get-simulation-mode.ts'
import {
  findLatestCompletedSimulation,
  findLatestPollSimulation,
} from '../../simulations/repository/simulation.repository.ts'
import { createReadSimulations } from '../../simulations/services/read-simulations.service.ts'
import type { Simulation } from '../../simulations/types/simulation.ts'
import { findManyPollSummariesBySimulationId } from '../repositories/poll.repository.ts'
import type { Poll, PollSummary } from '../types/poll.ts'

export type PollParticipationOptions =
  | {
      currentPollSimulation: Simulation | null
      canReuseExistingSimulation: false
    }
  | {
      currentPollSimulation: Simulation | null
      canReuseExistingSimulation: true
      reusableSimulation: Simulation
      reusableSimulationPolls: PollSummary[]
    }

export const getPollParticipationOptions = async ({
  poll,
  userId,
  logger,
}: {
  poll: Pick<Poll, 'id' | 'mode'>
  userId: string
  logger: Logger
}): Promise<PollParticipationOptions> => {
  const readSimulations = createReadSimulations({ logger })

  const [loadedCurrentPollSimulation, loadedReusableSimulation] =
    await Promise.all([
      findLatestPollSimulation({ userId, pollIdOrSlug: poll.id }),
      findLatestCompletedSimulation({ userId }),
    ])

  // Both are read in one batch, then picked back by id.
  const served = await readSimulations(
    [loadedCurrentPollSimulation, loadedReusableSimulation].filter(
      (simulation) => simulation !== null
    )
  )
  const pickServed = (loaded: Simulation | null) =>
    loaded ? (served.find(({ id }) => id === loaded.id) ?? null) : null
  const currentPollSimulation = pickServed(loadedCurrentPollSimulation)
  const maybeReusableSimulation = pickServed(loadedReusableSimulation)

  // A completed simulation is only offered for reuse when :
  // - the previous completed simulation has "mode" === "standard"
  // - the newer simulation also has "mode" === "standard"
  const canReuseExistingSimulation =
    !!maybeReusableSimulation &&
    poll.mode === 'standard' &&
    getSimulationMode(maybeReusableSimulation) === 'standard' &&
    !currentPollSimulation &&
    wasCreatedWithinSixMonths(maybeReusableSimulation)

  if (!canReuseExistingSimulation) {
    return {
      currentPollSimulation,
      canReuseExistingSimulation: false,
    }
  }

  const reusableSimulationPolls = await findManyPollSummariesBySimulationId({
    simulationId: maybeReusableSimulation.id,
  })

  return {
    currentPollSimulation,
    canReuseExistingSimulation,
    reusableSimulation: maybeReusableSimulation,
    reusableSimulationPolls,
  }
}

const SIX_MONTHS_IN_MS = 6 * 30 * 24 * 3600 * 1000 // months counted as 30 days (kept as-is after refactor)

const wasCreatedWithinSixMonths = (simulation: Simulation) =>
  Date.now() - simulation.date.getTime() < SIX_MONTHS_IN_MS
