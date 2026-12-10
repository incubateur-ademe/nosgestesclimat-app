'use client'

import { useState, type ChangeEvent } from 'react'

import {
  MIN_AIRPLANE_TRAVEL_COUNT,
  normalizeAirplaneTravelCount,
} from '../helpers/airplaneTravelHelpers'

interface UseAirplaneTravelCountOptions {
  count: number
  onChange: (count: number) => void
}

export function useAirplaneTravelCount({
  count,
  onChange,
}: UseAirplaneTravelCountOptions) {
  const [inputValue, setInputValue] = useState(() => String(count))
  const [previousCount, setPreviousCount] = useState(count)
  const [announcedCount, setAnnouncedCount] = useState<number | null>(null)

  if (previousCount !== count) {
    setPreviousCount(count)
    setInputValue(String(count))
  }

  const getBaseCount = () => {
    if (inputValue === '') return count

    const parsedValue = Number(inputValue)

    return Number.isInteger(parsedValue) &&
      parsedValue >= MIN_AIRPLANE_TRAVEL_COUNT
      ? parsedValue
      : count
  }

  const commitCount = (nextCount: number) => {
    const normalizedCount = normalizeAirplaneTravelCount(nextCount)

    setInputValue(String(normalizedCount))

    if (normalizedCount === count) return

    setAnnouncedCount(normalizedCount)
    onChange(normalizedCount)
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value

    setInputValue(nextValue)

    if (nextValue === '') return

    const parsedValue = Number(nextValue)

    if (
      Number.isInteger(parsedValue) &&
      parsedValue >= MIN_AIRPLANE_TRAVEL_COUNT &&
      parsedValue !== count
    ) {
      onChange(parsedValue)
    }
  }

  const handleBlur = () => {
    commitCount(
      inputValue === '' ? MIN_AIRPLANE_TRAVEL_COUNT : Number(inputValue)
    )
  }

  const increment = () => {
    commitCount(getBaseCount() + 1)
  }

  const decrement = () => {
    commitCount(Math.max(MIN_AIRPLANE_TRAVEL_COUNT, getBaseCount() - 1))
  }

  return {
    inputValue,
    canDecrement: getBaseCount() > MIN_AIRPLANE_TRAVEL_COUNT,
    announcedCount,
    handleChange,
    handleBlur,
    increment,
    decrement,
  }
}
