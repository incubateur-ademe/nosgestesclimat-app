import {
  EMAIL_PAGE_PATH,
  END_PAGE_PATH,
  SIMULATOR_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { getUserSession } from '@/services/auth/get-user-session'
import { getCurrentSimulation } from '@/services/simulations/get-current-simulation'
import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { findSimulationResultGroup } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { redirect } from 'next/navigation'

export interface PreResultPageData {
  simulationId: string
  nextHref: string
}

export async function getPreResultPageData(): Promise<PreResultPageData> {
  const user = await getUserSession()
  if (!user) {
    redirect(START_SIMULATION_PATH)
  }

  const currentSimulation = await getCurrentSimulation()
  if (!currentSimulation) {
    redirect(START_SIMULATION_PATH)
  }
  if (!isSimulationCompleted(currentSimulation)) {
    redirect(SIMULATOR_PATH)
  }

  const resultGroup = user.isAuth
    ? null
    : await findSimulationResultGroup({ id: currentSimulation.id })

  return {
    simulationId: currentSimulation.id,
    nextHref: !user.isAuth && resultGroup ? EMAIL_PAGE_PATH : END_PAGE_PATH,
  }
}
