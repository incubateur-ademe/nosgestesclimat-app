'use client'

import Question from '@/components/form/Question'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import HousingMembersFields from './HousingMembersFields'
import { useHousingMembersQuestion } from './housingMembersQuestion/useHousingMembersQuestion'

interface Props {
  question: DottedName
  onPartTimeToggle?: (state: 'opened' | 'closed') => void
}

export default function HousingMembersQuestionContent({
  question,
  onPartTimeToggle,
}: Props) {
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

  const handleTogglePanel = () => {
    onPartTimeToggle?.(isPanelOpen ? 'closed' : 'opened')
    togglePanel()
  }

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
}
