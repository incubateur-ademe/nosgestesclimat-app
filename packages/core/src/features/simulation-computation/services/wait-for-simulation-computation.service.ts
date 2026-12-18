import type { Logger } from '../../logger/index.ts'
import { findSimulationComputation } from '../repositories/simulation-computations.repository.ts'
import {
  isSimulationComputationInProgress,
  type SimulationComputationStatus,
} from '../types/computation.ts'

// Cap waiting at 5s so a slow or stalled worker never blocks navigation.
const COMPUTATION_POLL_DELAYS_MS = [
  1000, 500, 500, 500, 500, 1000, 1000,
] as const

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

interface WaitForSimulationComputationDeps {
  logger: Logger
  sleep?: (ms: number) => Promise<void>
}

/**
 * Waits up to 5s for a simulation's computation to finish; returns immediately
 * when no computation is in progress, and logs a warning on timeout.
 */
export function createWaitForSimulationComputation({
  logger,
  sleep = defaultSleep,
}: WaitForSimulationComputationDeps) {
  return async function waitForSimulationComputation(
    simulationId: string
  ): Promise<void> {
    let lastSeenStatus: SimulationComputationStatus | null =
      (await findSimulationComputation(simulationId))?.status ?? null
    if (!isSimulationComputationInProgress(lastSeenStatus)) return

    for (const delayMs of COMPUTATION_POLL_DELAYS_MS) {
      await sleep(delayMs)
      const computation = await findSimulationComputation(simulationId)
      lastSeenStatus = computation?.status ?? null
      if (!isSimulationComputationInProgress(lastSeenStatus)) return
    }

    logger.warn('Simulation computation unfinished after the 5s wait', {
      simulationId,
      status: lastSeenStatus,
    })
  }
}
