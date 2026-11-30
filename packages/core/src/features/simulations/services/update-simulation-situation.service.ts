import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Situation } from 'publicodes'
import type { Result } from '../../../lib/result.ts'
import { failure } from '../../../lib/result.ts'
import type { SimulationStatus } from '../../../prisma/generated/client.ts'
import type { ModelString } from '../../models/helpers/model-versions.ts'
import {
  SimulationCompletedError,
  SimulationNotFoundError,
  ZeroFootprintError,
} from '../errors/simulations.error.ts'
import { isSimulationCompleted } from '../helpers/simulation-guards.ts'
import { findSimulationProgressById } from '../repository/simulation-progress.repository.ts'
import { updateSimulation } from '../repository/simulation.repository.ts'
import type { ComputedResults } from '../validators/computed-results.schema.ts'
import type { SimulationStatus } from '../validators/simulation.schema.ts'

/**
 * Updates what changes when a user answers a question. Unlike  creation,
 * it neither creates the user nor touches group or poll membership:
 * those are established when the simulation is created or joined.
 */
export const updateSimulationSituation = async ({
  userId,
  simulationId,
  situation,
  foldedSteps,
  status,
  computedResults,
  model,
}: {
  userId: string
  simulationId: string
  situation: Situation<DottedName>
  foldedSteps: DottedName[]
  status: SimulationStatus
  computedResults: ComputedResults
  /** Written only when supplied in order to repair a broken model string */
  model?: ModelString
}): Promise<
  Result<
    void,
    SimulationNotFoundError | SimulationCompletedError | ZeroFootprintError
  >
> => {
  /** Zero carbon footprint = broken computation or pristine simulation, never
   * a real answer set. Refuse to persist so bad values don't overwrite stored
   * answers. */
  if (computedResults.carbone.bilan === 0) {
    return failure(new ZeroFootprintError())
  }

  const existing = await findSimulationProgressById({
    id: simulationId,
    userId,
  })

  if (!existing) {
    return failure(new SimulationNotFoundError())
  }

  if (isSimulationCompleted(existing)) {
    return failure(new SimulationCompletedError())
  }

  return await updateSimulation({
    id: simulationId,
    userId,
    situation,
    foldedSteps,
    status,
    computedResults,
    model,
  })
}
