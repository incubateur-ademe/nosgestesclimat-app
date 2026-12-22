'use client'

import Question from '@/components/form/Question'
import { captureHousingMembersPartTimeToggle } from '@/constants/tracking/trackers'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import type {
  FeatureFlagName,
  FeatureFlagValue,
} from '@/services/feature-flags/flags'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import HousingMembersQuestionContent from './HousingMembersQuestionContent'

const HOUSING_MEMBERS_FLAG = 'ab-test-housing-members' satisfies FeatureFlagName
const HOUSING_MEMBERS_VARIANT = 'detailed' satisfies FeatureFlagValue<
  typeof HOUSING_MEMBERS_FLAG
>

interface Props {
  question: DottedName
}

export default function HousingMembersABTest({ question }: Props) {
  const variant = useFeatureFlag(HOUSING_MEMBERS_FLAG)

  if (variant !== HOUSING_MEMBERS_VARIANT) {
    return <Question question={question} />
  }

  return (
    <HousingMembersQuestionContent
      question={question}
      onPartTimeToggle={(state) =>
        trackEvent(captureHousingMembersPartTimeToggle({ question, state }))
      }
    />
  )
}
