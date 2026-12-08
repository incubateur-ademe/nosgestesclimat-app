'use client'

import type { Evaluation } from 'publicodes'
import { type ComponentProps } from 'react'
import type { NumberFormatValues, NumericFormat } from 'react-number-format'
import RawNumberInput from './numberInput/RawNumberInput'

interface Props {
  unit?: string
  value?: Evaluation<number>
  placeholder?: string
  onChange: (values: NumberFormatValues) => void
  id?: string
  className?: string
}

export default function NumberInput({
  unit,
  value,
  placeholder,
  onChange,
  className,
  id,
  ...props
}: Omit<ComponentProps<typeof NumericFormat>, 'onChange'> & Props) {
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
