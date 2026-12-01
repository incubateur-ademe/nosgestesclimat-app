'use server'

import { getPollParticipation as getPollParticipationService } from '@nosgestesclimat/core/features/simulations/services/get-poll-participation.service'

import type { Simulation } from '@/helpers/server/model/simulations'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import type { Logger } from '@nosgestesclimat/core/features/logger/index'
import { toSimulationDto } from './simulation.dto'

export const getPollParticipation = logger.withSpan(
  'site.action.getPollParticipation',
  async ({
    pollIdOrSlug,
    logger,
  }: {
    pollIdOrSlug: string
    logger: Logger
  }): Promise<Simulation | undefined> => {
    const session = await getUserSession()
    if (!session) return undefined

    const simulation = await getPollParticipationService({
      userId: session.id,
      pollIdOrSlug,
      logger,
    })
    if (!simulation) return undefined

    return toSimulationDto(simulation)
  }
)
