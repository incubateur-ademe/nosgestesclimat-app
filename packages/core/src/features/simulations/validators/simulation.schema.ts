import {
  SIMULATION_STATUSES,
  type SimulationStatus,
} from '@nosgestesclimat/simulator'
import * as v from 'valibot'

export const SimulationStatusSchema = v.picklist(SIMULATION_STATUSES)

export type { SimulationStatus }
