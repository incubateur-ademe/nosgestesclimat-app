'use client'

import Trans from '@/components/translation/trans/TransClient'
import Button from '@/design-system/buttons/Button'
import { cn } from 'cn'
import { Plus } from 'lucide-react'
import PartTimeHousingMember from './PartTimeHousingMember'
import type {
  PartTimeHousingMemberData,
  PartTimeHousingMemberFrequency,
} from './partTimeHousingMember/types'
import { usePartTimeHousingMembersList } from './partTimeHousingMembersList/hooks/usePartTimeHousingMembersList'

interface Props {
  id?: string
  members: PartTimeHousingMemberData[]
  onChange: (members: PartTimeHousingMemberData[]) => void
  canAdd?: boolean
  getDisabledFrequencies?: (
    member: PartTimeHousingMemberData
  ) => readonly PartTimeHousingMemberFrequency[]
  className?: string
}

export default function PartTimeHousingMembersList({
  id = 'part-time-housing-members',
  members,
  onChange,
  canAdd = true,
  getDisabledFrequencies,
  className,
}: Props) {
  const {
    addButtonRef,
    getFirstRadioRef,
    canAdd: canAddMember,
    addMember,
    removeMember,
    changeMember,
  } = usePartTimeHousingMembersList({ members, onChange, canAdd })
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`

  return (
    <section
      id={id}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className={cn(
        'w-full rounded-2xl border border-slate-500 bg-white p-4',
        className
      )}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 id={titleId} className="font-bold">
            <Trans i18nKey="housingMembers.partTimeList.title">
              Personnes présentes une partie du temps
            </Trans>
          </h3>
          <p id={descriptionId} className="mt-2 max-w-md text-sm">
            <Trans i18nKey="housingMembers.partTimeList.description">
              Enfant en garde alternée, étudiant qui rentre le week-end, proche
              hébergé quelques mois… Ne les comptez pas au-dessus.
            </Trans>
          </p>
        </div>
        <Button
          ref={addButtonRef}
          type="button"
          variant="outlined"
          size="sm"
          className="shrink-0 gap-2"
          disabled={!canAddMember}
          onClick={addMember}>
          <Plus aria-hidden="true" className="size-4" />
          <Trans i18nKey="housingMembers.partTimeList.add">
            Ajouter une personne
          </Trans>
        </Button>
      </div>

      <ul className="mt-4 flex list-none flex-col gap-4 p-0">
        {members.map((member, index) => (
          <li key={member.id}>
            <PartTimeHousingMember
              member={member}
              personNumber={index + 1}
              onChange={changeMember}
              onRemove={removeMember}
              disabledFrequencies={getDisabledFrequencies?.(member)}
              firstRadioRef={getFirstRadioRef(member.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
