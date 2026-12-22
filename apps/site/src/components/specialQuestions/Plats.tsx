'use client'

import Question from '@/components/form/Question'
import useQuestion from '@/hooks/simulation/useQuestion'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import DishesNumberInfo from './plats/DishesNumberInfo'
import PlatsFrequencyInput from './plats/PlatsFrequencyInput'

const PLATS_FREQUENCY_FLAG = 'ab-test-question-plats' as const
const PLATS_FREQUENCY_VARIANT = 'frequence'

interface Props {
  question: DottedName
}

export default function Plats({ question }: Props) {
  const variant = useFeatureFlag(PLATS_FREQUENCY_FLAG)

  if (variant === PLATS_FREQUENCY_VARIANT) {
    return <PlatsFrequency question={question} />
  }

  return <PlatsMosaic question={question} />
}

function PlatsMosaic({ question }: Props) {
  const { isMissing } = useQuestion(question)

  return (
    <Question
      beforeInputsHelpText={!isMissing ? <DishesNumberInfo /> : null}
      question={question}
    />
  )
}

function PlatsFrequency({ question }: Props) {
  const { t } = useClientTranslation()

  return (
    <Question
      question={question}
      labelOverride={t(
        'simulator.customQuestions.plats.frequency.question',
        'Combien de fois par semaine mangez-vous de la viande ou du poisson ?'
      )}
      hideDescription
      hideSuggestions
      inputOverride={<PlatsFrequencyInput question={question} />}
    />
  )
}
