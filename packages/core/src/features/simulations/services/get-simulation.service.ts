import type { Logger } from '../../logger/index.ts'
import { findSimulationById } from '../repository/simulation.repository.ts'
import type { Simulation } from '../types/simulation.ts'
import { createReadSimulations } from './read-simulations.service.ts'

export const getSimulation = async ({
  id,
  userId,
  logger,
}: {
  id: string
  userId: string
  logger: Logger
}): Promise<Simulation | null> => {
  const readSimulations = createReadSimulations({ logger })

  const loaded = await findSimulationById({ id, userId })
  if (!loaded) return null

  const [simulation] = await readSimulations([loaded])
  return simulation
}
