import { AnswerDraftsContext } from '@/publicodes-state/providers/simulatorProvider/context'
import type { AnswerDrafts } from '@nosgestesclimat/simulator'
import { useContext } from 'react'

/** Answer drafts layered over the loaded simulator. Throws when absent. */
export default function useAnswerDrafts(): AnswerDrafts {
  const answerDrafts = useContext(AnswerDraftsContext)
  if (!answerDrafts) {
    throw new Error(
      'useAnswerDrafts() requires a loaded simulator inside SimulatorProvider.'
    )
  }
  return answerDrafts
}
