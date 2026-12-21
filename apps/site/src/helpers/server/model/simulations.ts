import type { ComputedResults, Situation } from '@/types/simulation'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { ModelString } from '@nosgestesclimat/core/features/models/helpers/model-versions'
import type { SimulationStatus } from '@nosgestesclimat/core/features/simulations/validators/simulation.schema'

export type SimulationMode = 'scolaire' | 'standard'

export interface Simulation {
  id: string
  date: Date | string
  situation: Situation
  foldedSteps: DottedName[]
  lockedFoldedSteps?: DottedName[]
  persona?: string
  computedResults: ComputedResults
  status: SimulationStatus
  model: ModelString
  /** Server-owned: absent on simulations that have not been persisted yet. */
  updatedAt?: string
}

/**
 * Tolerates an absent simulation in case the user has not taken the test yet.
 */
export function getSimulationMode(
  simulation: Pick<Simulation, 'model'> | undefined
): SimulationMode {
  return simulation?.model.startsWith('ED') ? 'scolaire' : 'standard'
}
