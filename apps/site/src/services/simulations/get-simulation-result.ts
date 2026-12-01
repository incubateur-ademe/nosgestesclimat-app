'use server'

import { getSimulationResult as getSimulationResultService } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'

import type { SimulationResult } from '@/helpers/server/model/simulationResult'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import type { Logger } from '@nosgestesclimat/core/features/logger/index'
import { notFound } from 'next/navigation'
import { toSimulationDto } from './simulation.dto'

export const getSimulationResult = logger.withSpan(
  'site.action.getSimulationResult',
  async ({
    id,
    logger,
  }: {
    id: string
    logger: Logger
  }): Promise<SimulationResult> => {
    const session = await getUserSession()
    if (!session) notFound()

    const result = await getSimulationResultService({
      id,
      userId: session.id,
      logger,
    })

    if (!result) notFound()

    return {
      ...result,
      simulation: toSimulationDto(result.simulation),
    }
  }
)
