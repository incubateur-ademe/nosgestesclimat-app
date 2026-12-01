import type { Logger } from '../../logger/index.ts'
import { findLatestSimulation } from '../repository/simulation.repository.ts'
import type { Simulation } from '../types/simulation.ts'
import { createReadSimulations } from './read-simulations.service.ts'

export const getCurrentSimulation = async ({
  userId,
  logger,
}: {
  userId: string
  logger: Logger
}): Promise<Simulation | null> => {
  const readSimulations = createReadSimulations({ logger })

  const loaded = await findLatestSimulation({ userId })
  if (!loaded) return null

  const [simulation] = await readSimulations([loaded])
  return simulation
}
