'use client'

import Trans from '@/components/translation/trans/TransClient'
import { DEFAULT_FOCUS_ELEMENT_ID } from '@/constants/accessibility'
import Button from '@/design-system/buttons/Button'
import { cn } from 'cn'
import type { HousingMembersSummaryData } from './housingMembersQuestion/useHousingMembersQuestion'
import HousingMembersSummary from './HousingMembersSummary'
import NumberOfOtherHousingMembersInput from './NumberOfOtherHousingMembersInput'
import type {
  PartTimeHousingMemberData,
  PartTimeHousingMemberFrequency,
} from './partTimeHousingMember/types'
import PartTimeHousingMembersList from './PartTimeHousingMembersList'
import YouAreAlreadyAccountedFor from './YouAreAlreadyAccountedFor'

interface Props {
  otherFullTimeMembers: number
  otherMembersMax: number
  onChangeOtherMembers: (value: number) => void
  partTimeMembers: PartTimeHousingMemberData[]
  onChangePartTimeMembers: (members: PartTimeHousingMemberData[]) => void
  canAddPartTimeMember: boolean
  getDisabledFrequencies: (
    member: PartTimeHousingMemberData
  ) => readonly PartTimeHousingMemberFrequency[]
  isPanelOpen: boolean
  onTogglePanel: () => void
  summary: HousingMembersSummaryData
  className?: string
}

export default function HousingMembersFields({
  otherFullTimeMembers,
  otherMembersMax,
  onChangeOtherMembers,
  partTimeMembers,
  onChangePartTimeMembers,
  canAddPartTimeMember,
  getDisabledFrequencies,
  isPanelOpen,
  onTogglePanel,
  summary,
  className,
}: Props) {
  return (
    <div className={cn('flex w-full flex-col items-start gap-4', className)}>
      <YouAreAlreadyAccountedFor />
      <NumberOfOtherHousingMembersInput
        id={DEFAULT_FOCUS_ELEMENT_ID}
        value={otherFullTimeMembers}
        max={otherMembersMax}
        onChange={onChangeOtherMembers}
      />

      <Button
        type="button"
        variant="link"
        size="xs"
        onClick={onTogglePanel}
        aria-expanded={isPanelOpen}
        aria-controls="part-time-housing-panel">
        {isPanelOpen ? (
          <Trans i18nKey="housingMembers.partTimeList.close">
            Fermer le panneau
          </Trans>
        ) : (
          <Trans i18nKey="housingMembers.partTimeList.open">
            Ajouter des personnes qui ne sont pas là 100 % du temps
          </Trans>
        )}
      </Button>

      <div
        id="part-time-housing-panel"
        hidden={!isPanelOpen}
        className="w-full">
        {isPanelOpen ? (
          <PartTimeHousingMembersList
            members={partTimeMembers}
            onChange={onChangePartTimeMembers}
            canAdd={canAddPartTimeMember}
            getDisabledFrequencies={getDisabledFrequencies}
          />
        ) : null}
      </div>

      {isPanelOpen ? <HousingMembersSummary summary={summary} /> : null}
    </div>
  )
}
