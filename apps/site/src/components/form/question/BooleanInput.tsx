import ChoiceInput from '@/components/misc/ChoiceInput'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { requestIdleCallback } from '@/utils/requestIdleCallback'
import type { NodeValue } from '@incubateur-ademe/nosgestesclimat'
import type { Answer } from '@nosgestesclimat/simulator'
import { useState } from 'react'

interface Props {
  value: NodeValue
  onAnswer: (answer: Answer<'boolean'>) => void
  onClear: () => void
  'data-testid': string
  label: string
  firstInputId?: string
}

export default function BooleanInput({
  value,
  onAnswer,
  onClear,
  label,
  firstInputId,
  ...props
}: Props) {
  const { t } = useClientTranslation()
  const [currentValue, setCurrentValue] = useState(value)

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="sr-only">{label}</legend>

      <ChoiceInput
        label={t('Oui')}
        labelText={t('Oui')}
        active={currentValue === true}
        onClick={() => {
          if (currentValue === true) {
            setCurrentValue(undefined)
            requestIdleCallback(onClear)
          } else {
            setCurrentValue(true)
            requestIdleCallback(() =>
              onAnswer({ kind: 'boolean', value: true })
            )
          }
        }}
        {...props}
        data-testid={`${props['data-testid']}-oui`}
        id={firstInputId}
      />

      <ChoiceInput
        label={t('Non')}
        labelText={t('Non')}
        active={currentValue === false}
        onClick={() => {
          if (currentValue === false) {
            setCurrentValue(undefined)
            requestIdleCallback(onClear)
          } else {
            setCurrentValue(false)
            requestIdleCallback(() =>
              onAnswer({ kind: 'boolean', value: false })
            )
          }
        }}
        {...props}
        data-testid={`${props['data-testid']}-non`}
      />
    </fieldset>
  )
}
