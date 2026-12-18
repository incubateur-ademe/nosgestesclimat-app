'use server'

import { PRE_RESULT_PATH } from '@/constants/urls/paths'
import type { SimulationResult } from '@/helpers/server/model/simulationResult'
import type { Locale } from '@/i18nConfig'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import { isSimulationComputationInProgress } from '@nosgestesclimat/core/features/simulation-computation/types/computation'
import { notFound, redirect } from 'next/navigation'

import { getLatestSimulationResultService } from './simulation-result.services'
import { toSimulationDto } from './simulation.dto'

export const getLatestSimulationResult = logger.withSpan(
  'site.action.getLatestSimulationResult',
  async ({
    withTendency,
    locale,
  }: {
    withTendency: boolean
    locale: Locale
  }): Promise<SimulationResult> => {
    const session = await getUserSession()
    if (!session) notFound()

    const result = await getLatestSimulationResultService({
      withTendency,
      userId: session.id,
      locale,
    })

    if (!result) notFound()
    if (isSimulationComputationInProgress(result.computationStatus)) {
      redirect(PRE_RESULT_PATH)
    }

    return {
      ...result,
      simulation: toSimulationDto(result.simulation),
    }
  }
)
