'use client'

import Question from '@/components/form/Question'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import type {
  FeatureFlagName,
  FeatureFlagValue,
} from '@/services/feature-flags/flags'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

import AirplaneTravelList from './AirplaneTravelList'
import { useAirplaneTravelQuestion } from './airplaneTravelQuestion/useAirplaneTravelQuestion'

const AIRPLANE_TRAVEL_FLAG = 'ab-test-airplane-travel' satisfies FeatureFlagName
const AIRPLANE_TRAVEL_VARIANT =
  'new-airplane-question' satisfies FeatureFlagValue<
    typeof AIRPLANE_TRAVEL_FLAG
  >

interface Props {
  question: DottedName
}

export default function AirplaneTravelQuestion({ question }: Props) {
  const variant = useFeatureFlag(AIRPLANE_TRAVEL_FLAG)

  if (variant !== AIRPLANE_TRAVEL_VARIANT) {
    return <Question question={question} />
  }

  return <AirplaneTravelQuestionContent question={question} />
}

function AirplaneTravelQuestionContent({ question }: Props) {
  const { t } = useClientTranslation()
  const { travels, onChange } = useAirplaneTravelQuestion(question)

  const label = t(
    'airplaneTravelQuestion.annual.label',
    'Vos vols en avion sur l’année'
  )
  const description = t(
    'airplaneTravelQuestion.annual.description',
    'Ajoutez vos voyages en avion effectués sur l’année. Les distances sont calculées à partir des aéroports de départ et d’arrivée.'
  )

  return (
    <Question
      question={question}
      labelOverride={label}
      descriptionOverride={description}
      inputOverride={
        <AirplaneTravelList travels={travels} onChange={onChange} />
      }
    />
  )
}
