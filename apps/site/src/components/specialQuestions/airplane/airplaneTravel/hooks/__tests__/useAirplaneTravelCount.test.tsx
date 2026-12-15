import { act, renderHook } from '@testing-library/react'
import { useState, type ChangeEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { MIN_AIRPLANE_TRAVEL_COUNT } from '../../constants'
import {
  normalizeAirplaneTravelCount,
  useAirplaneTravelCount,
} from '../useAirplaneTravelCount'

const changeEvent = (value: string) =>
  ({ target: { value } }) as ChangeEvent<HTMLInputElement>

function useControlledCount(initialCount = 1) {
  const [count, setCount] = useState(initialCount)
  const state = useAirplaneTravelCount({ count, onChange: setCount })

  return { ...state, count }
}

describe('useAirplaneTravelCount', () => {
  it('starts with the provided count and disables decrement at the minimum', () => {
    const { result } = renderHook(() => useControlledCount(1))

    expect(result.current.inputValue).toBe('1')
    expect(result.current.canDecrement).toBe(false)
    expect(result.current.announcedCount).toBeNull()
  })

  it('updates the count when a valid integer is typed', () => {
    const { result } = renderHook(() => useControlledCount(1))

    act(() => result.current.handleChange(changeEvent('3')))

    expect(result.current.inputValue).toBe('3')
    expect(result.current.count).toBe(3)
    expect(result.current.canDecrement).toBe(true)
  })

  it('keeps an empty input local until blur', () => {
    const { result } = renderHook(() => useControlledCount(2))

    act(() => result.current.handleChange(changeEvent('')))

    expect(result.current.inputValue).toBe('')
    expect(result.current.count).toBe(2)

    act(() => result.current.handleBlur())

    expect(result.current.inputValue).toBe('1')
    expect(result.current.count).toBe(1)
  })

  it('clamps values below the minimum on blur', () => {
    const { result } = renderHook(() => useControlledCount(1))

    act(() => result.current.handleChange(changeEvent('0')))
    expect(result.current.count).toBe(1)
    expect(result.current.inputValue).toBe('0')

    act(() => result.current.handleBlur())

    expect(result.current.inputValue).toBe('1')
    expect(result.current.count).toBe(1)
  })

  it('truncates decimals on blur', () => {
    const { result } = renderHook(() => useControlledCount(1))

    act(() => result.current.handleChange(changeEvent('2.9')))
    expect(result.current.count).toBe(1)

    act(() => result.current.handleBlur())

    expect(result.current.inputValue).toBe('2')
    expect(result.current.count).toBe(2)
  })

  it('increments and decrements while announcing the new count', () => {
    const { result } = renderHook(() => useControlledCount(1))

    act(() => result.current.increment())

    expect(result.current.count).toBe(2)
    expect(result.current.inputValue).toBe('2')
    expect(result.current.canDecrement).toBe(true)
    expect(result.current.announcedCount).toBe(2)

    act(() => result.current.decrement())

    expect(result.current.count).toBe(1)
    expect(result.current.inputValue).toBe('1')
    expect(result.current.canDecrement).toBe(false)
  })

  it('syncs the input when the count is changed externally', () => {
    const onChange = vi.fn()
    const { result, rerender } = renderHook(
      ({ count }: { count: number }) =>
        useAirplaneTravelCount({ count, onChange }),
      { initialProps: { count: 1 } }
    )

    rerender({ count: 5 })

    expect(result.current.inputValue).toBe('5')
  })
})

describe('normalizeAirplaneTravelCount', () => {
  it('falls back to the minimum for non-finite values', () => {
    expect(normalizeAirplaneTravelCount(Number.NaN)).toBe(
      MIN_AIRPLANE_TRAVEL_COUNT
    )
    expect(normalizeAirplaneTravelCount(Number.POSITIVE_INFINITY)).toBe(
      MIN_AIRPLANE_TRAVEL_COUNT
    )
  })

  it('clamps values below the minimum', () => {
    expect(normalizeAirplaneTravelCount(0)).toBe(MIN_AIRPLANE_TRAVEL_COUNT)
    expect(normalizeAirplaneTravelCount(-4)).toBe(MIN_AIRPLANE_TRAVEL_COUNT)
  })

  it('keeps valid integers and truncates decimals', () => {
    expect(normalizeAirplaneTravelCount(1)).toBe(1)
    expect(normalizeAirplaneTravelCount(12)).toBe(12)
    expect(normalizeAirplaneTravelCount(2.9)).toBe(2)
  })
})
