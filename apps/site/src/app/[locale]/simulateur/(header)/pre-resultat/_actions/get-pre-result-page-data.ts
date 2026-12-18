import {
  EMAIL_PAGE_PATH,
  END_PAGE_PATH,
  SIMULATOR_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { getUserSession } from '@/services/auth/get-user-session'
import { isSimulationComputationInProgress } from '@nosgestesclimat/core/features/simulation-computation/types/computation'
import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { getCurrentSimulationWithComputation } from '@nosgestesclimat/core/features/simulations/services/get-current-simulation-with-computation.service'
import { findSimulationResultGroup } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { redirect } from 'next/navigation'

export interface PreResultPageData {
  simulationId: string
  isComputing: boolean
  nextHref: string
}

export async function getPreResultPageData(): Promise<PreResultPageData> {
  const user = await getUserSession()
  if (!user) {
    redirect(START_SIMULATION_PATH)
  }

  const current = await getCurrentSimulationWithComputation({ userId: user.id })
  if (!current) {
    redirect(START_SIMULATION_PATH)
  }
  if (!isSimulationCompleted(current.simulation)) {
    redirect(SIMULATOR_PATH)
  }

  const resultGroup = user.isAuth
    ? null
    : await findSimulationResultGroup(current.simulation)

  return {
    simulationId: current.simulation.id,
    isComputing: isSimulationComputationInProgress(current.computationStatus),
    nextHref: !user.isAuth && resultGroup ? EMAIL_PAGE_PATH : END_PAGE_PATH,
  }
}
