import {
  END_PAGE_PATH,
  PRE_RESULT_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { getCachedRules } from '@/helpers/modelFetching/getCachedRules'
import { parseModel } from '@/helpers/server/model/models'
import type { Locale } from '@/i18nConfig'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import { toSimulationDto } from '@/services/simulations/simulation.dto'
import { isSimulationComputationInProgress } from '@nosgestesclimat/core/features/simulation-computation/types/computation'
import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { getCurrentSimulationWithComputation } from '@nosgestesclimat/core/features/simulations/services/get-current-simulation-with-computation.service'
import { redirect } from 'next/navigation'

export async function getSimulationLayoutData(locale: Locale) {
  const user = await getUserSession()
  if (!user) {
    redirect(START_SIMULATION_PATH)
  }

  const current = await getCurrentSimulationWithComputation({ userId: user.id })
  if (!current) {
    // Warn, without an `Error`: no stack is needed, the `scope` below names
    // the view this happened in.
    logger.warn('No current simulation, redirecting to the start page', {
      scope: 'site.view.simulationLayout',
    })
    redirect(START_SIMULATION_PATH)
  }

  if (isSimulationCompleted(current.simulation)) {
    redirect(
      isSimulationComputationInProgress(current.computationStatus)
        ? PRE_RESULT_PATH
        : END_PAGE_PATH
    )
  }

  const currentSimulation = toSimulationDto(current.simulation)
  const rules = await getCachedRules({
    modelStr: currentSimulation.model,
    locale,
  })
  const model = parseModel(currentSimulation.model)

  return { user, currentSimulation, rules, model }
}
