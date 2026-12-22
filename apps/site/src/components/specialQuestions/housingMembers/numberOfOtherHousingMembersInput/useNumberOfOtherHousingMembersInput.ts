'use client'

import { useCallback } from 'react'

interface Options {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
}

export function useNumberOfOtherHousingMembersInput({
  value,
  onChange,
  min = 0,
  max = 29,
  disabled = false,
}: Options) {
  const canDecrement = !disabled && value > min
  const canIncrement = !disabled && value < max

  const decrement = useCallback(() => {
    if (canDecrement) onChange(value - 1)
  }, [canDecrement, onChange, value])

  const increment = useCallback(() => {
    if (canIncrement) onChange(value + 1)
  }, [canIncrement, onChange, value])

  const isAllowedValue = useCallback(
    (nextValue: number | undefined) =>
      nextValue === undefined ||
      (Number.isInteger(nextValue) && nextValue >= min && nextValue <= max),
    [max, min]
  )

  const changeValue = useCallback(
    (nextValue: number | undefined) => {
      if (nextValue === undefined) {
        onChange(min)
        return
      }
      if (isAllowedValue(nextValue)) onChange(nextValue)
    },
    [isAllowedValue, min, onChange]
  )

  return {
    min,
    max,
    canDecrement,
    canIncrement,
    decrement,
    increment,
    isAllowedValue,
    changeValue,
  }
}
