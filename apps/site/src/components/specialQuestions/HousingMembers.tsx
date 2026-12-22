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
import HousingMembersFields from './housingMembers/HousingMembersFields'
import { useHousingMembersQuestion } from './housingMembers/housingMembersQuestion/useHousingMembersQuestion'

const HOUSING_MEMBERS_FLAG = 'ab-test-housing-members' satisfies FeatureFlagName
const HOUSING_MEMBERS_VARIANT = 'detailed' satisfies FeatureFlagValue<
  typeof HOUSING_MEMBERS_FLAG
>

interface Props {
  question: DottedName
}

interface ContentProps extends Props {
  onPartTimeToggle?: (state: 'opened' | 'closed') => void
}

export default function HousingMembers({ question }: Props) {
  const variant = useFeatureFlag(HOUSING_MEMBERS_FLAG)

  if (variant !== HOUSING_MEMBERS_VARIANT) {
    return <Question question={question} />
  }

  return (
    <HousingMembersContent
      question={question}
      onPartTimeToggle={(state) =>
        trackEvent(captureHousingMembersPartTimeToggle({ question, state }))
      }
    />
  )
}

function HousingMembersContent({ question, onPartTimeToggle }: ContentProps) {
  const {
    state,
    summary,
    isPanelOpen,
    togglePanel,
    otherMembersMax,
    canAddPartTimeMember,
    getDisabledFrequencies,
    changeOtherMembers,
    changePartTimeMembers,
    clearQuestion,
  } = useHousingMembersQuestion(question)

  return (
    <Question
      question={question}
      descriptionOverride=""
      hideSuggestions
      onBeforeSkip={clearQuestion}
      inputOverride={
        <HousingMembersFields
          otherFullTimeMembers={state.otherFullTimeMembers}
          otherMembersMax={otherMembersMax}
          onChangeOtherMembers={changeOtherMembers}
          partTimeMembers={state.partTimeMembers}
          onChangePartTimeMembers={changePartTimeMembers}
          canAddPartTimeMember={canAddPartTimeMember}
          getDisabledFrequencies={getDisabledFrequencies}
          isPanelOpen={isPanelOpen}
          onTogglePanel={handleTogglePanel}
          summary={summary}
        />
      }
    />
  )

  function handleTogglePanel() {
    onPartTimeToggle?.(isPanelOpen ? 'closed' : 'opened')
    togglePanel()
  }
}
