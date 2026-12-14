'use client'

import { useSimulator } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useMemo } from 'react'

interface Props {
  question: DottedName
}

export default function Question({ question }: Props) {
  const simulator = useSimulator()
  const { label, kind, choices } = useMemo(
    () => simulator.getQuestion(question),
    [simulator, question]
  )
  return (
    <li>
      <strong>- {question}</strong>
      <div>question: {label} </div>
      <div>type: {kind} </div>
      {choices && (
        <ul>
          {Object.entries(choices).map(([key, value]) => (
            <li key={key}>- {value}</li>
          ))}
        </ul>
      )}
    </li>
  )
}
