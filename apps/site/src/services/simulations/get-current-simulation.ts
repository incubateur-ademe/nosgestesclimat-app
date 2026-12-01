'use server'

import { getCurrentSimulation as getCurrentSimulationService } from '@nosgestesclimat/core/features/simulations/services/get-current-simulation.service'

import type { Simulation } from '@/helpers/server/model/simulations'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import { toSimulationDto } from './simulation.dto'

export const getCurrentSimulation = logger.withSpan(
  'site.action.getCurrentSimulation',
  async ({ logger }): Promise<Simulation | undefined> => {
    const session = await getUserSession()
    if (!session) return undefined

    const simulation = await getCurrentSimulationService({
      userId: session.id,
      logger,
    })
    if (!simulation) return undefined

    return toSimulationDto(simulation)
  }
)
