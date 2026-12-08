import type { FootprintSources } from '@nosgestesclimat/core/features/footprint-sources/types/footprint-source'
import type {
  SimulationResultGroupInfo,
  Tendency,
} from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'

import type { Simulation } from '@/helpers/server/model/simulations'

export interface SimulationResult {
  simulation: Simulation
  group: SimulationResultGroupInfo | null
  tendency: Tendency | null
  /** The simulation's footprint details, `null` when it has no evaluations */
  footprintSources: FootprintSources | null
}
