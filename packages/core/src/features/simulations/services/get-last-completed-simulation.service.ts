import type { Logger } from '../../logger/index.ts'
import { findLatestCompletedSimulation } from '../repository/simulation.repository.ts'
import type { Simulation } from '../types/simulation.ts'
import { createReadSimulations } from './read-simulations.service.ts'

export const getLastCompletedSimulation = async ({
  userId,
  logger,
}: {
  userId: string
  logger: Logger
}): Promise<Simulation | null> => {
  const readSimulations = createReadSimulations({ logger })

  const loaded = await findLatestCompletedSimulation({ userId })
  if (!loaded) return null

  const [simulation] = await readSimulations([loaded])
  return simulation
}
