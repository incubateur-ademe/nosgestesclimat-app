'use server'

import { getFootprintSources } from '@nosgestesclimat/core/features/footprint-sources/services/get-footprint-sources.service'
import { getLatestSimulationResult as getLatestSimulationResultService } from '@nosgestesclimat/core/features/simulations/services/get-latest-simulation-result.service'

import type {
  FootprintSourcesOption,
  SimulationResult,
} from '@/helpers/server/model/simulationResult'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import type { Logger } from '@nosgestesclimat/core/features/logger/index'
import { notFound } from 'next/navigation'

import { toSimulationDto } from './simulation.dto'

export const getLatestSimulationResult = logger.withSpan(
  'site.action.getLatestSimulationResult',
  async ({
    withTendency,
    logger,
    ...options
  }: {
    withTendency: boolean
    logger: Logger
  } & FootprintSourcesOption): Promise<SimulationResult> => {
    const session = await getUserSession()
    if (!session) notFound()

    const result = await getLatestSimulationResultService({
      withTendency,
      userId: session.id,
      logger,
    })

    if (!result) notFound()

    const footprintSources = options.withFootprintSources
      ? await getFootprintSources({
          simulationId: result.simulation.id,
          userId: session.id,
          locale: options.locale,
        })
      : null

    return {
      ...result,
      simulation: toSimulationDto(result.simulation),
      footprintSources,
    }
  }
)
