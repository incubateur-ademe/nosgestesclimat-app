import type { Logger } from '../../logger/index.ts'
import { findCompletedSimulations } from '../repository/simulation.repository.ts'
import type { Simulation } from '../types/simulation.ts'
import { createReadSimulations } from './read-simulations.service.ts'

export const listCompletedSimulations = async ({
  userId,
  limit = 10,
  logger,
}: {
  userId: string
  limit?: number
  logger: Logger
}): Promise<Simulation[]> => {
  const readSimulations = createReadSimulations({ logger })

  const loaded = await findCompletedSimulations({ userId, limit })

  return readSimulations(loaded)
}
