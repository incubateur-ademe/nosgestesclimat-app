import { LOCALE_FR_KEY } from '@/i18nConfig'
import { renderHook } from '@testing-library/react'
import { useParams } from 'next/navigation'
import { describe, expect, it, vi } from 'vitest'
import { useLocale } from '../useLocale'

vi.unmock('@/hooks/useLocale')

vi.mock('next/navigation', () => ({
  useParams: vi.fn(),
}))

const mockParams = (params: unknown) => {
  vi.mocked(useParams).mockReturnValue(params as never)
}

describe('useLocale', () => {
  it('falls back to French when Next route params are unavailable', () => {
    mockParams(null)

    const { result } = renderHook(() => useLocale())

    expect(result.current).toBe(LOCALE_FR_KEY)
  })

  it('returns the locale from Next route params', () => {
    mockParams({ locale: 'en' })

    const { result } = renderHook(() => useLocale())

    expect(result.current).toBe('en')
  })

  it('falls back to French for an unsupported locale', () => {
    mockParams({ locale: 'de' })

    const { result } = renderHook(() => useLocale())

    expect(result.current).toBe(LOCALE_FR_KEY)
  })
})
