'use server'

import { getFootprintSources } from '@nosgestesclimat/core/features/footprint-sources/services/get-footprint-sources.service'
import { getSimulationResult as getSimulationResultService } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'

import type {
  FootprintSourcesOption,
  SimulationResult,
} from '@/helpers/server/model/simulationResult'
import { getUserSession } from '@/services/auth/get-user-session'
import { notFound } from 'next/navigation'
import { toSimulationDto } from './simulation.dto'

export const getSimulationResult = async (
  id: string,
  options: FootprintSourcesOption = {}
): Promise<SimulationResult> => {
  const session = await getUserSession()
  if (!session) notFound()

  // The footprint source read is scoped to the session user, so it can run
  // alongside the simulation read.
  const [result, footprintSources] = await Promise.all([
    getSimulationResultService({
      id,
      userId: session.id,
    }),
    options.withFootprintSources
      ? getFootprintSources({
          simulationId: id,
          userId: session.id,
          locale: options.locale,
        })
      : null,
  ])

  if (!result) notFound()

  return {
    ...result,
    simulation: toSimulationDto(result.simulation),
    footprintSources,
  }
}
