import type { FootprintSources } from '@nosgestesclimat/core/features/footprint-sources/types/footprint-source'
import type {
  SimulationResultGroupInfo,
  Tendency,
} from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'

import type { Simulation } from '@/helpers/server/model/simulations'
import type { Locale } from '@/i18nConfig'

export interface SimulationResult {
  simulation: Simulation
  group: SimulationResultGroupInfo | null
  tendency: Tendency | null
  /** `null` unless asked for with `withFootprintSources` */
  footprintSources: FootprintSources
}

/** Off by default: only the carbon results pages read footprint sources. */
export type FootprintSourcesOption =
  | { withFootprintSources?: false }
  | { withFootprintSources: true; locale: Locale }
