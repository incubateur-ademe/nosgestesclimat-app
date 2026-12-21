import type { Simulation } from '@/helpers/server/model/simulations'
import { serializeModel } from '@nosgestesclimat/core/features/models/helpers/model-versions'
import type { Simulation as SimulationEntity } from '@nosgestesclimat/core/features/simulations/types/simulation'

export function toSimulationDto(simulation: SimulationEntity): Simulation {
  return {
    id: simulation.id,
    date: simulation.date.toISOString(),
    situation: simulation.situation,
    foldedSteps: simulation.foldedSteps,
    lockedFoldedSteps: simulation.lockedFoldedSteps,
    computedResults:
      simulation.computedResults as Simulation['computedResults'],
    status: simulation.status,
    model: serializeModel(simulation.model),
    updatedAt: simulation.updatedAt.toISOString(),
  }
}
