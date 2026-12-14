'use client'

import Question from '@/components/form/Question'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

import AirplaneTravelList from './AirplaneTravelList'
import { useAirplaneTravelQuestion } from './airplaneTravelQuestion/useAirplaneTravelQuestion'

const AIRPLANE_TRAVEL_FLAG = 'ab-test-airplane-travel' as const
const AIRPLANE_TRAVEL_VARIANT = 'new-airplane-question'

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
  const { travels, onChange } = useAirplaneTravelQuestion(question)

  return (
    <Question
      question={question}
      inputOverride={
        <AirplaneTravelList initialTravels={travels} onChange={onChange} />
      }
    />
  )
}
