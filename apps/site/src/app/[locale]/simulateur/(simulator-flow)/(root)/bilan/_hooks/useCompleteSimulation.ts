import { REFINED_SIMULATION_PREVIOUS_BILAN_KEY } from '@/constants/storage'
import { useFormFlow } from '@/providers/form/FormFlowProvider'
import { useSimulationMeta } from '@/providers/SimulationMetaProvider'
import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import { completeMinorQuestions as completeMinorQuestionsAction } from '@/services/simulations/complete-minor-questions'
import { completeSimulation as completeSimulationAction } from '@/services/simulations/complete-simulation'
import type { CompleteSimulationPayload } from '@/services/simulations/complete-simulation-payload.schema'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import { getComputedResults } from '@nosgestesclimat/core/features/simulations/helpers/get-computed-results'
import { useTransition } from 'react'

export function useCompleteSimulation() {
  const { id, model, initialBilan } = useSimulationMeta()
  const [isPending, startTransition] = useTransition()
  const simulator = useSimulator()
  const flow = useFormFlow()

  return {
    isPending,
    completeSimulation() {
      startTransition(async () => {
        // Live getters include drafts, folds, and status committed by goNext() in the same tick.
        const payload = {
          id,
          model,
          status: flow.status,
          situation:
            simulator.situation as CompleteSimulationPayload['situation'],
          foldedSteps: simulator.foldedSteps,
          computedResults: getComputedResults(simulator.engine),
        }

        if (payload.status === 'full_result_seen') {
          if (initialBilan !== undefined) {
            safeLocalStorage.setItem(
              REFINED_SIMULATION_PREVIOUS_BILAN_KEY,
              JSON.stringify({ simulationId: id, previousBilan: initialBilan })
            )
          }
          await completeMinorQuestionsAction(payload)
          return
        }

        await completeSimulationAction(payload)
      })
    },
  }
}
