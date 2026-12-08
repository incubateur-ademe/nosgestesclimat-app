import { useSimulator } from '@/publicodes-state'
import { useMemo } from 'react'
import { useOptionalSimulation } from '../../../hooks/useCurrentSimulation/useCurrentSimulation'

/** The form's question model, re-read when the simulation moves. */
export default function useQuestions() {
  const simulator = useSimulator()
  const simulation = useOptionalSimulation()
  const situation = simulation?.situation
  const foldedSteps = simulation?.foldedSteps

  return useMemo(
    () => simulator.questions(),
    // The simulator owns the state; the mirrored references trigger re-reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [simulator, situation, foldedSteps]
  )
}
