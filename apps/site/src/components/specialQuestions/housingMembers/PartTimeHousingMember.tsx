'use client'

import Trans from '@/components/translation/trans/TransClient'
import Button from '@/design-system/buttons/Button'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { cn } from 'cn'
import { Check } from 'lucide-react'
import type { Ref } from 'react'
import {
  PART_TIME_HOUSING_MEMBER_FREQUENCIES,
  type PartTimeHousingMemberData,
  type PartTimeHousingMemberFrequency,
} from './partTimeHousingMember/types'

const FREQUENCY_LABELS: Record<
  PartTimeHousingMemberFrequency,
  { i18nKey: string; label: string }
> = {
  threeQuarters: {
    i18nKey: 'housingMembers.partTimeMember.frequencies.threeQuarters',
    label: 'La plupart du temps, ¾',
  },
  half: {
    i18nKey: 'housingMembers.partTimeMember.frequencies.half',
    label: 'La moitié du temps garde alternée, ½',
  },
  quarter: {
    i18nKey: 'housingMembers.partTimeMember.frequencies.quarter',
    label: 'Les week-ends, ¼',
  },
  weeksPerYear: {
    i18nKey: 'housingMembers.partTimeMember.frequencies.weeksPerYear',
    label: 'Quelques semaines par an (vacances), 1/10',
  },
}

interface Props {
  member: PartTimeHousingMemberData
  personNumber: number
  onChange: (member: PartTimeHousingMemberData) => void
  onRemove: (id: string) => void
  disabledFrequencies?: readonly PartTimeHousingMemberFrequency[]
  disabled?: boolean
  firstRadioRef?: Ref<HTMLInputElement>
  className?: string
}

export default function PartTimeHousingMember({
  member,
  personNumber,
  onChange,
  onRemove,
  disabledFrequencies = [],
  disabled = false,
  firstRadioRef,
  className,
}: Props) {
  const { t } = useClientTranslation()
  const title = t(
    'housingMembers.partTimeMember.title',
    'Personne {{number}}',
    {
      number: personNumber,
    }
  )

  return (
    <fieldset
      className={cn(
        'bg-primary-50 border-primary-700 w-full rounded-2xl border p-4',
        className
      )}>
      <legend className="sr-only">{title}</legend>
      <div className="mb-4 flex items-center justify-between gap-4">
        <span aria-hidden="true" className="font-bold">
          {title}
        </span>
        <Button
          type="button"
          variant="link"
          className="py-0"
          disabled={disabled}
          onClick={() => onRemove(member.id)}
          aria-label={t(
            'housingMembers.partTimeMember.removeLabel',
            'Retirer la personne {{number}}',
            { number: personNumber }
          )}>
          <Trans i18nKey="housingMembers.partTimeMember.remove">Retirer</Trans>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {PART_TIME_HOUSING_MEMBER_FREQUENCIES.map((frequency, index) => {
          const { i18nKey, label } = FREQUENCY_LABELS[frequency]
          const isChecked = member.frequency === frequency
          const isDisabled = disabled || disabledFrequencies.includes(frequency)

          return (
            <label
              key={frequency}
              className={cn(
                'focus-within:ring-primary-700 inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-offset-2',
                isChecked
                  ? 'border-primary-700 bg-primary-700 font-medium text-white'
                  : 'border-primary-700 text-primary-700 hover:bg-primary-50 bg-white',
                isDisabled && 'cursor-not-allowed opacity-50'
              )}>
              <input
                ref={index === 0 ? firstRadioRef : undefined}
                type="radio"
                name={`part-time-housing-member-${member.id}`}
                value={frequency}
                checked={isChecked}
                disabled={isDisabled}
                onChange={() => onChange({ ...member, frequency })}
                className="sr-only"
              />
              {isChecked ? (
                <Check aria-hidden="true" className="size-4 shrink-0" />
              ) : null}
              <Trans i18nKey={i18nKey}>{label}</Trans>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
