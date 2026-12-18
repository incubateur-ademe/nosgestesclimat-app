'use client'

import { useFormFlow } from '@/providers/form/FormFlowProvider'
import { useSimulationMeta } from '@/providers/SimulationMetaProvider'
import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import { updateSimulationSituation } from '@/services/simulations/update-simulation-situation'
import type { UpdateSimulationSituationPayload } from '@/services/simulations/update-simulation-situation-payload.schema'
import { useDebounce } from '@/utils/debounce'
import { getComputedResults } from '@nosgestesclimat/core/features/simulations/helpers/get-computed-results'
import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { useEffect } from 'react'

/**
 * Saves the answers of the simulation being taken, trailing the last change by
 * 5 seconds: the delay is what turns a burst of answers into a single write.
 */
export function useAutoSaveSimulation() {
  const { id, model } = useSimulationMeta()
  const { situation, foldedSteps, engine } = useSimulator()
  const { status } = useFormFlow()

  const debouncedSave = useDebounce(
    async (payload: UpdateSimulationSituationPayload) => {
      // The result is not used here: the server logs the failure, with its
      // context.
      await updateSimulationSituation(payload)
    },
    5000
  )

  useEffect(() => {
    /**
     * Persisting a completed status freezes the simulation server-side and
     * makes the simulator layout redirect to the end page. Completing is the
     * "Terminer" button's job, so the last answer waits for it.
     */
    if (status === 'not_started' || isSimulationCompleted({ status })) return

    debouncedSave({
      id,
      model,
      situation: situation as UpdateSimulationSituationPayload['situation'],
      foldedSteps,
      status,
      computedResults: getComputedResults(engine),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [situation, foldedSteps])
}
