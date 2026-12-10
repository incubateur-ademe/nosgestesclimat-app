import { useCurrentSimulation, useSimulator } from '@/publicodes-state'
import { completeSimulation as completeSimulationAction } from '@/services/simulations/complete-simulation'
import type { CompleteSimulationPayload } from '@/services/simulations/complete-simulation-payload.schema'
import { getComputedResults } from '@nosgestesclimat/core/features/simulations/helpers/get-computed-results'
import { useTransition } from 'react'

export function useCompleteSimulation() {
  const currentSimulation = useCurrentSimulation()
  const [isPending, startTransition] = useTransition()
  const simulator = useSimulator()

  return {
    isPending,
    completeSimulation() {
      startTransition(async () => {
        const { id, model, status } = currentSimulation
        // Live getters include drafts or folds committed by goNext() in the same tick.
        await completeSimulationAction({
          id,
          model,
          status,
          situation:
            simulator.situation as CompleteSimulationPayload['situation'],
          foldedSteps: simulator.foldedSteps,
          computedResults: getComputedResults(simulator.engine),
        })
      })
    },
  }
}
