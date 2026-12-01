'use server'

import { listCompletedSimulations as listCompletedSimulationsService } from '@nosgestesclimat/core/features/simulations/services/list-completed-simulations.service'

import type { Simulation } from '@/helpers/server/model/simulations'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import type { Logger } from '@nosgestesclimat/core/features/logger/index'
import { toSimulationDto } from './simulation.dto'

export const listCompletedSimulations = logger.withSpan(
  'site.action.listCompletedSimulations',
  async ({
    limit,
    logger,
  }: {
    limit?: number
    logger: Logger
  }): Promise<Simulation[]> => {
    const session = await getUserSession()
    if (!session) return []

    const simulations = await listCompletedSimulationsService({
      userId: session.id,
      limit,
      logger,
    })

    return simulations.map(toSimulationDto)
  }
)
