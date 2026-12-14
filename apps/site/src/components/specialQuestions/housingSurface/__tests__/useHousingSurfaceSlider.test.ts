import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useHousingSurfaceSlider } from '../useHousingSurfaceSlider'

const { useQuestionMock } = vi.hoisted(() => ({ useQuestionMock: vi.fn() }))

vi.mock('@/publicodes-state', () => ({
  useQuestion: useQuestionMock,
}))

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, fallback: string) => fallback,
  }),
}))

function mockQuestion({
  situationValue,
  value,
}: {
  situationValue?: unknown
  value?: unknown
}) {
  useQuestionMock.mockReturnValue({
    rule: { situationValue, value },
    answer: vi.fn(),
    clear: vi.fn(),
  })
}

describe('useHousingSurfaceSlider', () => {
  beforeEach(() => {
    useQuestionMock.mockReset()
  })

  it('uses the situation value when the question is answered', () => {
    mockQuestion({ situationValue: 45, value: 45 })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBe(45)
  })

  it('displays the rounded default value when the question is unanswered', () => {
    mockQuestion({ situationValue: undefined, value: 91.5 })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBe(92)
  })

  it('falls back to null when no value is available', () => {
    mockQuestion({ situationValue: undefined, value: undefined })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBeNull()
  })

  it('keeps a value above the slider maximum and exposes the input maximum', () => {
    mockQuestion({ situationValue: 450, value: 450 })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBe(450)
    expect(result.current.max).toBe(300)
    expect(result.current.inputMax).toBe(999)
  })
})
