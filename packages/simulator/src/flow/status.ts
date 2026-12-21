import type { QuestionModel } from '../simulator/questions/getQuestions.ts'

export const SIMULATION_STATUSES = [
  'not_started',
  'answering_major_questions',
  'major_questions_result_seen',
  'answering_minor_questions',
  'full_result_seen',
] as const

export type SimulationStatus = (typeof SIMULATION_STATUSES)[number]

/**
 * A simulation is completed once it has produced a footprint, from the major
 * questions or from the full set.
 */
export const COMPLETED_SIMULATION_STATUSES = [
  'major_questions_result_seen',
  'answering_minor_questions',
  'full_result_seen',
] as const satisfies readonly SimulationStatus[]

export type CompletedSimulationStatus =
  (typeof COMPLETED_SIMULATION_STATUSES)[number]

const COMPLETED_SIMULATION_STATUS_SET: ReadonlySet<SimulationStatus> = new Set(
  COMPLETED_SIMULATION_STATUSES
)

/** Check whether a lifecycle status represents a completed simulation. */
export function isCompletedSimulationStatus(
  status: SimulationStatus
): status is CompletedSimulationStatus {
  return COMPLETED_SIMULATION_STATUS_SET.has(status)
}

/** Check whether a simulation has reached a completed status. */
export function isSimulationCompleted(simulation: {
  status: SimulationStatus
}): boolean {
  return COMPLETED_SIMULATION_STATUS_SET.has(simulation.status)
}

/** Derive lifecycle status from remaining questions without retrograding a completed simulation. */
export function deriveSimulationStatus(
  currentStatus: SimulationStatus,
  questions: Pick<QuestionModel, 'relevantQuestions' | 'remainingQuestions'>
): SimulationStatus {
  if (currentStatus === 'answering_minor_questions') {
    return questions.remainingQuestions.length === 0
      ? 'full_result_seen'
      : 'answering_minor_questions'
  }
  if (isCompletedSimulationStatus(currentStatus)) {
    return currentStatus
  }
  if (
    questions.relevantQuestions.length === 0 ||
    questions.remainingQuestions.length === questions.relevantQuestions.length
  ) {
    return 'not_started'
  }
  if (questions.remainingQuestions.length === 0) {
    return 'major_questions_result_seen'
  }
  return 'answering_major_questions'
}
