'use server'

import type { SimulationResult } from '@/helpers/server/model/simulationResult'
import type { Locale } from '@/i18nConfig'
import { getUserSession } from '@/services/auth/get-user-session'
import { notFound } from 'next/navigation'
import { getSimulationResultService } from './simulation-result.services'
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
  })

  if (!result) notFound()

  return {
    ...result,
    simulation: toSimulationDto(result.simulation),
  }
}
