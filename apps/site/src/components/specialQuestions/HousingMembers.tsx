'use client'

import Question from '@/components/form/Question'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import HousingMembersFields from './housingMembers/HousingMembersFields'
import { useHousingMembersQuestion } from './housingMembers/housingMembersQuestion/useHousingMembersQuestion'

interface Props {
  question: DottedName
  onPartTimeToggle?: (state: 'opened' | 'closed') => void
}

export default function HousingMembers({ question, onPartTimeToggle }: Props) {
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
