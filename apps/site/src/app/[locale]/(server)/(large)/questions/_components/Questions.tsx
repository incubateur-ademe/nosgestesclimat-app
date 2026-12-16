'use client'

import { useOptionalSimulator } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { getNamespace } from '@nosgestesclimat/simulator'
import { useMemo } from 'react'
import Question from './questions/Question'

export default function Questions() {
  const simulator = useOptionalSimulator()
  const categories: DottedName[] = simulator?.categories ?? []
  const everyQuestions = simulator?.everyQuestions ?? []

  const orderedQuestions = useMemo(
    () =>
      everyQuestions.sort(
        (a, b) =>
          categories.indexOf((getNamespace(a, 1) ?? '') as DottedName) -
          categories.indexOf((getNamespace(b, 1) ?? '') as DottedName)
      ),
    [everyQuestions, categories]
  )

  return (
    <ul role="list">
      {orderedQuestions.map((question) => (
        <Question key={question} question={question} />
      ))}
    </ul>
  )
}
