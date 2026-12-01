import type { Logger } from '../../logger/index.ts'
import { findLatestPollSimulation } from '../repository/simulation.repository.ts'
import type { Simulation } from '../types/simulation.ts'
import { createReadSimulations } from './read-simulations.service.ts'

export const getPollParticipation = async ({
  userId,
  pollIdOrSlug,
  logger,
}: {
  userId: string
  pollIdOrSlug: string
  logger: Logger
}): Promise<Simulation | null> => {
  const readSimulations = createReadSimulations({ logger })

  const loaded = await findLatestPollSimulation({ userId, pollIdOrSlug })
  if (!loaded) return null

  const [simulation] = await readSimulations([loaded])
  return simulation
}
