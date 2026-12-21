import type { Result } from '../../../lib/result.ts'
import { failure, success } from '../../../lib/result.ts'
import {
  SimulationCompletedError,
  SimulationIncompleteError,
  SimulationNotFoundError,
  type StartMinorQuestionsError,
} from '../errors/simulations.error.ts'
import {
  findSimulationById,
  updateSimulationStatus,
} from '../repository/simulation.repository.ts'

/**
 * Transitions a major-completed simulation into `answering_minor_questions` and
 * locks its phase-1 `foldedSteps`. Idempotent when already answering minor
 * questions; refuses incomplete or full-result simulations.
 */
export const startMinorQuestions = async ({
  userId,
  simulationId,
}: {
  userId: string
  simulationId: string
}): Promise<Result<void, StartMinorQuestionsError>> => {
  const existing = await findSimulationById({
    id: simulationId,
    userId,
  })

  if (!existing) {
    return failure(new SimulationNotFoundError(simulationId))
  }

  if (existing.status === 'full_result_seen') {
    return failure(new SimulationCompletedError())
  }

  if (existing.status === 'answering_minor_questions') {
    return success()
  }

  if (existing.status !== 'major_questions_result_seen') {
    return failure(new SimulationIncompleteError())
  }

  return await updateSimulationStatus({
    id: simulationId,
    userId,
    status: 'answering_minor_questions',
    lockedFoldedSteps: existing.foldedSteps,
  })
}
