'use client'

import type { Answer } from '@nosgestesclimat/simulator'
import type { Evaluation } from 'publicodes'
import { type ComponentProps } from 'react'
import type { NumericFormat } from 'react-number-format'
import RawNumberInput from './numberInput/RawNumberInput'
import { useNumberInputState } from './numberInput/useNumberInputState'

interface Props {
  unit?: string
  value?: Evaluation<number>
  placeholder?: string
  onAnswer: (answer: Answer<'number'>) => void
  onClear: () => void
  id?: string
  className?: string
}

export default function NumberInput({
  unit,
  value: defaultValue,
  placeholder,
  onAnswer,
  onClear,
  className,
  id,
  ...props
}: ComponentProps<typeof NumericFormat> & Props) {
  const { value, onChange } = useNumberInputState({
    value: defaultValue,
    onChange: onAnswer,
    onClear,
  })

  return (
    <RawNumberInput
      className={className}
      value={value}
      placeholder={value === undefined ? placeholder : ''}
      handleValueChange={onChange}
      id={id}
      unit={unit}
      {...props}
    />
  )
}
