import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useHousingSurfaceSlider } from '../useHousingSurfaceSlider'

const { useAnswerDraftMock, useQuestionMock } = vi.hoisted(() => ({
  useAnswerDraftMock: vi.fn(),
  useQuestionMock: vi.fn(),
}))

vi.mock('@/hooks/simulation/useAnswerDraft', () => ({
  default: useAnswerDraftMock,
}))

vi.mock('@/hooks/simulation/useQuestion', () => ({
  default: useQuestionMock,
}))

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, fallback: string) => fallback,
  }),
}))

function mockQuestion({ answer, value }: { answer?: number; value?: unknown }) {
  useQuestionMock.mockReturnValue({ value })
  useAnswerDraftMock.mockReturnValue({
    kind: 'number',
    value: answer,
    onChange: vi.fn(),
    outOfBoundsQuestions: [],
  })
}

describe('useHousingSurfaceSlider', () => {
  beforeEach(() => {
    useAnswerDraftMock.mockReset()
    useQuestionMock.mockReset()
  })

  it('uses the situation value when the question is answered', () => {
    mockQuestion({ answer: 45, value: 45 })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBe(45)
  })

  it('displays the rounded default value when the question is unanswered', () => {
    mockQuestion({ answer: undefined, value: 91.5 })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBe(92)
  })

  it('falls back to null when no value is available', () => {
    mockQuestion({ answer: undefined, value: undefined })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBeNull()
  })

  it('keeps a value above the slider maximum and exposes the input maximum', () => {
    mockQuestion({ answer: 450, value: 450 })

    const { result } = renderHook(() =>
      useHousingSurfaceSlider('logement . surface')
    )

    expect(result.current.value).toBe(450)
    expect(result.current.max).toBe(300)
    expect(result.current.inputMax).toBe(999)
  })
})
