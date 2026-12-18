import type { SimulationComputationStatus } from '@nosgestesclimat/core/features/simulation-computation/types/computation'
import type {
  SimulationResultGroupInfo,
  Tendency,
} from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'

import type { Simulation } from '@/helpers/server/model/simulations'

export interface SimulationResult {
  simulation: Simulation
  group: SimulationResultGroupInfo | null
  tendency: Tendency | null
  /** The simulation's footprint details, `null` when it has no evaluations */
  footprintSources: FootprintSources | null
  /** Status of the server-side computation job, `null` when no job exists */
  computationStatus: SimulationComputationStatus | null
}
