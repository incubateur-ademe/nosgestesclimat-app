import type { SimulationStatus } from '@nosgestesclimat/simulator'

export {
  COMPLETED_SIMULATION_STATUSES,
  isCompletedSimulationStatus,
  isSimulationCompleted,
  type CompletedSimulationStatus,
} from '@nosgestesclimat/simulator'

/** Statuses `completeSimulation` accepts: major completion and the legacy full result. */
export const COMPLETION_SIMULATION_STATUSES = [
  'major_questions_result_seen',
  'full_result_seen',
] as const satisfies readonly SimulationStatus[]

export type CompletionSimulationStatus =
  (typeof COMPLETION_SIMULATION_STATUSES)[number]

const COMPLETION_SIMULATION_STATUS_SET: ReadonlySet<SimulationStatus> = new Set(
  COMPLETION_SIMULATION_STATUSES
)

export const isCompletionSimulationStatus = (
  status: SimulationStatus
): status is CompletionSimulationStatus =>
  COMPLETION_SIMULATION_STATUS_SET.has(status)
