'use client'

import NumberInput from '@/components/form/question/NumberInput'
import Trans from '@/components/translation/trans/TransClient'
import Button from '@/design-system/buttons/Button'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { cn } from 'cn'
import { Minus, Plus } from 'lucide-react'
import { useNumberOfOtherHousingMembersInput } from './numberOfOtherHousingMembersInput/hooks/useNumberOfOtherHousingMembersInput'

interface Props {
  id?: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
  className?: string
}

export default function NumberOfOtherHousingMembersInput({
  id = 'other-housing-members',
  value,
  onChange,
  min,
  max,
  disabled = false,
  className,
}: Props) {
  const { t } = useClientTranslation()
  const {
    min: minimum,
    max: maximum,
    canDecrement,
    canIncrement,
    decrement,
    increment,
    isAllowedValue,
    changeValue,
  } = useNumberOfOtherHousingMembersInput({
    value,
    onChange,
    min,
    max,
    disabled,
  })
  const labelId = `${id}-label`
  const descriptionId = `${id}-description`

  return (
    <div
      className={cn(
        'flex w-full flex-col gap-4 rounded-2xl border border-slate-500 bg-white p-4 sm:flex-row sm:items-center sm:justify-between',
        className
      )}>
      <div>
        <label id={labelId} htmlFor={id} className="block font-bold">
          <Trans i18nKey="housingMembers.otherMembers.label">
            Les autres personnes qui vivent chez vous
          </Trans>
        </label>
        <p id={descriptionId} className="mt-1 text-sm text-slate-700">
          <Trans i18nKey="housingMembers.otherMembers.description">
            Conjoint, enfants, colocataires…
          </Trans>
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="outlined"
          size="sm"
          className="size-11 rounded-full p-0"
          disabled={!canDecrement}
          onClick={decrement}
          aria-label={t(
            'housingMembers.otherMembers.decrement',
            'Retirer une autre personne du foyer'
          )}>
          <Minus aria-hidden="true" className="size-5" />
        </Button>
        <NumberInput
          id={id}
          data-testid={id}
          value={value}
          disabled={disabled}
          decimalScale={0}
          allowNegative={false}
          min={minimum}
          max={maximum}
          isAllowed={({ floatValue }) => isAllowedValue(floatValue)}
          onChange={({ floatValue }) => changeValue(floatValue)}
          aria-labelledby={labelId}
          aria-describedby={descriptionId}
          className="w-20 rounded-lg px-2 py-2 text-center"
        />
        <Button
          type="button"
          size="sm"
          className="size-11 rounded-full p-0"
          disabled={!canIncrement}
          onClick={increment}
          aria-label={t(
            'housingMembers.otherMembers.increment',
            'Ajouter une autre personne au foyer'
          )}>
          <Plus aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </div>
  )
}
