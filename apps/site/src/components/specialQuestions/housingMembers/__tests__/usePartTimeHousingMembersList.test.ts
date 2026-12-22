import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  createMember,
  usePartTimeHousingMembersList,
} from '../partTimeHousingMembersList/usePartTimeHousingMembersList'

describe('usePartTimeHousingMembersList', () => {
  it('creates the first available stable member id', () => {
    expect(createMember([])).toEqual({ id: 'member-0' })
    expect(createMember([{ id: 'member-0' }, { id: 'member-2' }])).toEqual({
      id: 'member-1',
    })
  })

  it('adds an incomplete member only when addition is allowed', () => {
    const onChange = vi.fn()
    const { result, rerender } = renderHook(
      ({ canAdd }) =>
        usePartTimeHousingMembersList({ members: [], onChange, canAdd }),
      { initialProps: { canAdd: true } }
    )

    act(() => result.current.addMember())
    expect(onChange).toHaveBeenLastCalledWith([{ id: 'member-0' }])

    onChange.mockClear()
    rerender({ canAdd: false })
    act(() => result.current.addMember())
    expect(onChange).not.toHaveBeenCalled()
  })

  it('changes only the matching member', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      usePartTimeHousingMembersList({
        members: [{ id: 'member-0' }, { id: 'member-1' }],
        onChange,
      })
    )

    act(() =>
      result.current.changeMember({ id: 'member-1', frequency: 'half' })
    )

    expect(onChange).toHaveBeenCalledWith([
      { id: 'member-0' },
      { id: 'member-1', frequency: 'half' },
    ])
  })

  it('removes the requested member', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      usePartTimeHousingMembersList({
        members: [{ id: 'member-0' }, { id: 'member-1' }],
        onChange,
      })
    )

    act(() => result.current.removeMember('member-0'))

    expect(onChange).toHaveBeenCalledWith([{ id: 'member-1' }])
  })
})
