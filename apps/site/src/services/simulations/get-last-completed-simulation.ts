'use server'

import { getLastCompletedSimulation as getLastCompletedSimulationService } from '@nosgestesclimat/core/features/simulations/services/get-last-completed-simulation.service'

import type { Simulation } from '@/helpers/server/model/simulations'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import { toSimulationDto } from './simulation.dto'

export const getLastCompletedSimulation = logger.withSpan(
  'site.action.getLastCompletedSimulation',
  async ({ logger }): Promise<Simulation | undefined> => {
    const session = await getUserSession()
    if (!session) return undefined

    const simulation = await getLastCompletedSimulationService({
      userId: session.id,
      logger,
    })
    if (!simulation) return undefined

    return toSimulationDto(simulation)
  }
)
