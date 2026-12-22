'use client'

import { useOptionalSimulationMeta } from '@/providers/SimulationMetaProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useCallback, useState } from 'react'
import type * as v from 'valibot'
import {
  clearSpecialQuestionStorage,
  readSpecialQuestionStorage,
  writeSpecialQuestionStorage,
} from './specialQuestionStorage'

interface UseSpecialQuestionStorageOptions<T> {
  question: DottedName
  schema: v.GenericSchema<unknown, T>
  getFallback: () => T
}

export function useSpecialQuestionStorage<T>({
  question,
  schema,
  getFallback,
}: UseSpecialQuestionStorageOptions<T>) {
  const { id: simulationId } = useOptionalSimulationMeta() ?? {}
  const [{ value: initialValue, hasStoredValue }] = useState(() => {
    const fallback = getFallback()
    const storedValue = readSpecialQuestionStorage({
      simulationId,
      question,
      schema,
      fallback,
    })

    return {
      value: storedValue,
      hasStoredValue: storedValue !== fallback,
    }
  })
  const [value, setValue] = useState<T>(initialValue)

  const updateValue = useCallback(
    (nextValue: T) => {
      setValue(nextValue)
      writeSpecialQuestionStorage({ simulationId, question, value: nextValue })
    },
    [question, simulationId]
  )

  const clear = useCallback(() => {
    clearSpecialQuestionStorage({ simulationId, question })
  }, [question, simulationId])

  return { value, updateValue, clear, simulationId, hasStoredValue }
}
