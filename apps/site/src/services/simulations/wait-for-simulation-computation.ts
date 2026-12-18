import logger from '@/logger/logger.server'
import { createWaitForSimulationComputation } from '@nosgestesclimat/core/features/simulation-computation/services/wait-for-simulation-computation.service'

export const waitForSimulationComputation = createWaitForSimulationComputation({
  logger,
})
