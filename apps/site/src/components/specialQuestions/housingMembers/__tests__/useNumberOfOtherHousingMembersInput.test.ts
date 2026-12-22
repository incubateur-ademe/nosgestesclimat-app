import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useNumberOfOtherHousingMembersInput } from '../numberOfOtherHousingMembersInput/useNumberOfOtherHousingMembersInput'

describe('useNumberOfOtherHousingMembersInput', () => {
  it('increments and decrements within the default bounds', () => {
    const onChange = vi.fn()
    const { result, rerender } = renderHook(
      ({ value }) => useNumberOfOtherHousingMembersInput({ value, onChange }),
      { initialProps: { value: 1 } }
    )

    act(() => result.current.increment())
    expect(onChange).toHaveBeenLastCalledWith(2)

    rerender({ value: 2 })
    act(() => result.current.decrement())
    expect(onChange).toHaveBeenLastCalledWith(1)
  })

  it('does not emit values outside the bounds or while disabled', () => {
    const onChange = vi.fn()
    const { result, rerender } = renderHook(
      ({ value, disabled }) =>
        useNumberOfOtherHousingMembersInput({ value, onChange, disabled }),
      { initialProps: { value: 0, disabled: false } }
    )

    expect(result.current.canDecrement).toBe(false)
    act(() => result.current.decrement())
    expect(onChange).not.toHaveBeenCalled()

    rerender({ value: 29, disabled: false })
    expect(result.current.canIncrement).toBe(false)
    act(() => result.current.increment())
    expect(onChange).not.toHaveBeenCalled()

    rerender({ value: 1, disabled: true })
    act(() => result.current.increment())
    act(() => result.current.decrement())
    expect(onChange).not.toHaveBeenCalled()
  })

  it('validates integer text input and uses the minimum for an empty value', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useNumberOfOtherHousingMembersInput({ value: 0, onChange })
    )

    expect(result.current.isAllowedValue(3)).toBe(true)
    expect(result.current.isAllowedValue(1.5)).toBe(false)
    expect(result.current.isAllowedValue(30)).toBe(false)
    expect(result.current.isAllowedValue(-1)).toBe(false)
    expect(result.current.isAllowedValue(undefined)).toBe(true)

    act(() => result.current.changeValue(3))
    expect(onChange).toHaveBeenLastCalledWith(3)

    act(() => result.current.changeValue(1.5))
    act(() => result.current.changeValue(30))
    expect(onChange).toHaveBeenCalledTimes(1)

    act(() => result.current.changeValue(undefined))
    expect(onChange).toHaveBeenLastCalledWith(0)
  })
})
