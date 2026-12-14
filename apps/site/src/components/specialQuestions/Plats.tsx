import Question from '@/components/form/Question'
import { useSimulator } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useMemo } from 'react'
import DishesNumberInfo from './plats/DishesNumberInfo'

export default function Plats({ question }: { question: DottedName }) {
  const simulator = useSimulator()
  const { isMissing } = useMemo(
    () => simulator.getQuestion(question),
    [simulator, question]
  )

  return (
    <Question
      beforeInputsHelpText={!isMissing ? <DishesNumberInfo /> : null}
      question={question}
    />
  )
}
