'use client'

import type { Evaluation } from 'publicodes'
import { type ComponentProps, useState } from 'react'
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
  onFocus,
  onBlur,
  className,
  id,
  ...props
}: Omit<ComponentProps<typeof NumericFormat>, 'onChange'> & Props) {
  const [isFocused, setIsFocused] = useState(false)

  return (
    <RawNumberInput
      className={className}
      value={value}
      placeholder={!isFocused && value === undefined ? placeholder : ''}
      handleValueChange={onChange}
      onFocus={(event) => {
        setIsFocused(true)
        onFocus?.(event)
      }}
      onBlur={(event) => {
        setIsFocused(false)
        onBlur?.(event)
      }}
      id={id}
      unit={unit}
      {...props}
    />
  )
}
