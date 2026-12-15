'use client'

import useQuestion from '@/hooks/simulation/useQuestion'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

interface Props {
  question: DottedName
}

export default function Question({ question }: Props) {
  const { label, kind, choices } = useQuestion(question)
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
