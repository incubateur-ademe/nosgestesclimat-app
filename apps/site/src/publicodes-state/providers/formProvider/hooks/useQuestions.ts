import { useSimulator } from '@/publicodes-state'
import { useMemo } from 'react'

/** The form's question model, re-read when the simulation moves. */
export default function useQuestions() {
  const simulator = useSimulator()

  return useMemo(() => simulator.getQuestions(), [simulator])
}
