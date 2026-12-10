import logger from '@/logger/logger.server'
import { createGetLatestSimulationResult } from '@nosgestesclimat/core/features/simulations/services/get-latest-simulation-result.service'
import { createGetSimulationResult } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'

// Built once with the site's dependencies. Not a `'use server'` module, which
// may only export async functions.
export const getSimulationResultService = createGetSimulationResult({ logger })

export const getLatestSimulationResultService = createGetLatestSimulationResult(
  { logger }
)
