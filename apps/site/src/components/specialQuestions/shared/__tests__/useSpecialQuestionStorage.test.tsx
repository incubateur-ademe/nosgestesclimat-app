import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { act, renderHook } from '@testing-library/react'
import * as v from 'valibot'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSpecialQuestionStorageKey } from '../specialQuestionStorage'
import { useSpecialQuestionStorage } from '../useSpecialQuestionStorage'

const SIMULATION_ID = 'simulation-id'
const QUESTION = 'logement . habitants' as DottedName
const STORAGE_KEY = getSpecialQuestionStorageKey(SIMULATION_ID, QUESTION)
const schema = v.object({ count: v.number() })

const { simulationState } = vi.hoisted(() => ({
  simulationState: {
    current: undefined as { id?: string } | undefined,
  },
}))

vi.mock('@/providers/SimulationMetaProvider', () => ({
  useOptionalSimulationMeta: () => simulationState.current,
}))

describe('useSpecialQuestionStorage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    simulationState.current = { id: SIMULATION_ID }
    vi.clearAllMocks()
  })

  const renderStorageHook = () =>
    renderHook(() =>
      useSpecialQuestionStorage({
        question: QUESTION,
        schema,
        getFallback: () => ({ count: 0 }),
      })
    )

  it('initializes state from validated stored data', () => {
    safeLocalStorage.setItem(STORAGE_KEY, '{"count":2}')

    const { result } = renderStorageHook()

    expect(result.current.value).toEqual({ count: 2 })
    expect(result.current.hasStoredValue).toBe(true)
  })

  it('uses the fallback for absent or invalid stored data', () => {
    const first = renderStorageHook()
    expect(first.result.current.value).toEqual({ count: 0 })
    expect(first.result.current.hasStoredValue).toBe(false)
    first.unmount()

    safeLocalStorage.setItem(STORAGE_KEY, '{"count":"invalid"}')
    const second = renderStorageHook()
    expect(second.result.current.value).toEqual({ count: 0 })
    expect(second.result.current.hasStoredValue).toBe(false)
  })

  it('updates state and writes immediately', () => {
    const { result } = renderStorageHook()

    act(() => result.current.updateValue({ count: 3 }))

    expect(result.current.value).toEqual({ count: 3 })
    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBe('{"count":3}')
  })

  it('updates state without writing when simulation id is absent', () => {
    simulationState.current = undefined
    const setItemSpy = vi.spyOn(safeLocalStorage, 'setItem')
    const { result } = renderStorageHook()

    act(() => result.current.updateValue({ count: 4 }))

    expect(result.current.value).toEqual({ count: 4 })
    expect(setItemSpy).not.toHaveBeenCalled()
  })

  it('clears the scoped stored value', () => {
    safeLocalStorage.setItem(STORAGE_KEY, '{"count":2}')
    const { result } = renderStorageHook()

    act(() => result.current.clear())

    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
