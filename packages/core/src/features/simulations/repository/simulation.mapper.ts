import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Situation } from 'publicodes'
import { parseModel } from '../../models/helpers/model-versions.ts'
import type { Model } from '../../models/types/model.ts'
import type { Simulation } from '../types/simulation.ts'
import type { SimulationStatus } from '../validators/simulation.schema.ts'
import { isValidSimulation } from '../validators/simulation.validator.ts'

type SimulationRow = {
  id: string
  date: Date
  model: string
  status: SimulationStatus
  situation: unknown
  foldedSteps: unknown
  lockedFoldedSteps: string[]
  computedResults: unknown
  createdAt: Date
  updatedAt: Date
  userId: string | null
}

/**
 * Maps a Prisma row to the `Simulation` entity. Returns `null` when the model
 * string cannot be parsed or the `computedResults` do not match the current
 * shape. Legacy simulations predating this shape are kept in the database but
 * exposed as if they did not exist.
 */
export const mapSimulation = (row: SimulationRow): Simulation | null => {
  if (!isValidSimulation(row)) {
    return null
  }

  const model = parseModel(row.model) as Model

  return {
    id: row.id,
    date: row.date,
    model,
    status: row.status,
    situation: row.situation as Situation<DottedName>,
    foldedSteps: row.foldedSteps as DottedName[],
    lockedFoldedSteps: row.lockedFoldedSteps as DottedName[],
    computedResults: row.computedResults,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    userId: row.userId,
  }
}
