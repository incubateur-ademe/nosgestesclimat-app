'use server'

import { getSimulationResult as getSimulationResultService } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'

import type { SimulationResult } from '@/helpers/server/model/simulationResult'
import type { Locale } from '@/i18nConfig'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import { notFound } from 'next/navigation'
import { toSimulationDto } from './simulation.dto'

export const getSimulationResult = async (
  id: string,
  locale: Locale
): Promise<SimulationResult> => {
  const session = await getUserSession()
  if (!session) notFound()

  const result = await getSimulationResultService({
    id,
    userId: session.id,
    locale,
    logger,
  })

  if (!result) notFound()

  return {
    ...result,
    simulation: toSimulationDto(result.simulation),
  }
}
