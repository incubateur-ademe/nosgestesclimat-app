import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useHousingSurfaceSlider } from '../useHousingSurfaceSlider'

const { useRuleMock } = vi.hoisted(() => ({ useRuleMock: vi.fn() }))

vi.mock('@/publicodes-state', () => ({
  useRule: useRuleMock,
}))

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, fallback: string) => fallback,
  }),
}))

function mockRule({
  situationValue,
  value,
}: {
  situationValue?: unknown
  value?: unknown
}) {
  useRuleMock.mockReturnValue({
    situationValue,
    value,
    setValue: vi.fn(),
  })
}

describe('useHousingSurfaceSlider', () => {
  beforeEach(() => {
    useRuleMock.mockReset()
  })

  it('uses the situation value when the question is answered', () => {
    mockRule({ situationValue: 45, value: 45 })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBe(45)
  })

  it('displays the rounded default value when the question is unanswered', () => {
    mockRule({ situationValue: undefined, value: 91.5 })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBe(92)
  })

  it('falls back to null when no value is available', () => {
    mockRule({ situationValue: undefined, value: undefined })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBeNull()
  })

  it('keeps a value above the slider maximum and exposes the input maximum', () => {
    mockRule({ situationValue: 450, value: 450 })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBe(450)
    expect(result.current.max).toBe(300)
    expect(result.current.inputMax).toBe(999)
  })
})
