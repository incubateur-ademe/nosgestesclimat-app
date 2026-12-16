import Question from '@/components/form/Question'
import useQuestion from '@/hooks/simulation/useQuestion'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import DishesNumberInfo from './plats/DishesNumberInfo'

export default function Plats({ question }: { question: DottedName }) {
  const { isMissing } = useQuestion(question)

  return (
    <Question
      beforeInputsHelpText={!isMissing ? <DishesNumberInfo /> : null}
      question={question}
    />
  )
}
