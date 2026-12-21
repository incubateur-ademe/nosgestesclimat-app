import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Situation } from 'publicodes'
import type { Result } from '../../../lib/result.ts'
import { failure } from '../../../lib/result.ts'
import type { ModelString } from '../../models/helpers/model-versions.ts'
import {
  SimulationCompletedError,
  SimulationNotFoundError,
} from '../errors/simulations.error.ts'
import { isSimulationEditable } from '../helpers/simulation-guards.ts'
import { findSimulationProgressById } from '../repository/simulation-progress.repository.ts'
import { updateSimulation } from '../repository/simulation.repository.ts'
import type { SimulationStatus } from '../validators/simulation.schema.ts'

/**
 * Updates what changes when a user answers a question. Unlike creation,
 * it neither creates the user nor touches group or poll membership:
 * those are established when the simulation is created or joined.
 */
export const updateSimulationSituation = async ({
  userId,
  simulationId,
  situation,
  foldedSteps,
  status,
  model,
}: {
  userId: string
  simulationId: string
  situation: Situation<DottedName>
  foldedSteps: DottedName[]
  status: SimulationStatus
  /** Written only when supplied in order to repair a broken model string */
  model?: ModelString
}): Promise<
  Result<void, SimulationNotFoundError | SimulationCompletedError>
> => {
  const existing = await findSimulationProgressById({
    id: simulationId,
    userId,
  })

  if (!existing) {
    return failure(new SimulationNotFoundError())
  }

  if (!isSimulationEditable(existing)) {
    return failure(new SimulationCompletedError())
  }

  const nextStatus =
    existing.status === 'answering_minor_questions'
      ? 'answering_minor_questions'
      : status

  return await updateSimulation({
    id: simulationId,
    userId,
    situation,
    foldedSteps,
    status: nextStatus,
    model,
  })
}
