import type { ComputationStatus } from '../../../prisma/generated/enums.ts'

export type SimulationComputationStatus = ComputationStatus

/** Whether a computation job is still queued or running. */
export const isSimulationComputationInProgress = (
  status: SimulationComputationStatus | null | undefined
): boolean => status === 'pending' || status === 'processing'

export interface SimulationComputation {
  simulationId: string
  status: SimulationComputationStatus
  startedAt: Date | null
  completedAt: Date | null
  error: string | null
}
