import logger from '@/logger/logger.server'
import { fetchManyEcv } from '@/services/impact-co2/fetch-many-ecv'
import { createGetLatestSimulationResult } from '@nosgestesclimat/core/features/simulations/services/get-latest-simulation-result.service'
import { createGetSimulationResult } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'

// Built once with the site's dependencies. Not a `'use server'` module, which
// may only export async functions.
const deps = { logger, fetchManyEcv }

export const getSimulationResultService = createGetSimulationResult(deps)

export const getLatestSimulationResultService =
  createGetLatestSimulationResult(deps)
