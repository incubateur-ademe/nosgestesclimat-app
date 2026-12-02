import type {
  Engine,
  MissingVariables,
  SafeEvaluate,
  Situation,
} from '@/publicodes-state/types'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { checkIfDottedNameShouldNotBeIgnored } from '@nosgestesclimat/simulator/checkIfDottedNameShouldNotBeIgnored'
import { useCallback } from 'react'

interface Props {
  engine: Engine | undefined
  safeEvaluate: SafeEvaluate
  rawMissingVariables: MissingVariables
}
/**
 * Update the engine situation and the simulation situation
 */
export function useAddToEngineSituation({
  engine,
  safeEvaluate,
  rawMissingVariables,
}: Props) {
  const addToEngineSituation = useCallback(
    (situationToAdd: Situation): Situation => {
      if (!engine) {
        return {}
      }
      // Merge over the engine's live situation, not the render's: an answer
      // committed after the next question rendered would otherwise be erased
      // by that question's first write.
      engine.setSituation({ ...engine.getSituation(), ...situationToAdd })

      // The current engine situation might have been filtered with Publicodes filtering logic.
      const safeSituation = engine.getSituation()

      const cleanSituation = Object.fromEntries(
        Object.entries(safeSituation).filter(([dottedName]) => {
          return checkIfDottedNameShouldNotBeIgnored({
            dottedName: dottedName as DottedName,
            safeEvaluate,
            rawMissingVariables,
          })
        })
      )

      engine.setSituation(cleanSituation)

      return cleanSituation
    },
    [engine, rawMissingVariables, safeEvaluate]
  )

  return { addToEngineSituation }
}
