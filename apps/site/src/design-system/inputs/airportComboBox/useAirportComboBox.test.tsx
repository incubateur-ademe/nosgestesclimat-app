import { AirportDataLoadError } from '@nosgestesclimat/core/features/airplane-travel/errors/airport-data-load.error'
import { AirportSearchError } from '@nosgestesclimat/core/features/airplane-travel/errors/airport-search.error'
import {
  CDG,
  LHR,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import type * as AirportSearchService from '@nosgestesclimat/core/features/airplane-travel/services/search-airports.service'
import type { Airport } from '@nosgestesclimat/core/features/airplane-travel/types/airport.type'
import { failure, success, type Result } from '@nosgestesclimat/core/lib/result'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAirportLabel, useAirportComboBox } from './useAirportComboBox'

const { searchAirportsMock } = vi.hoisted(() => ({
  searchAirportsMock: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/airplane-travel/services/search-airports.service',
  async (importOriginal) => {
    const actual = await importOriginal<typeof AirportSearchService>()
    return {
      ...actual,
      searchAirports: searchAirportsMock,
    }
  }
)

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })

  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

describe('useAirportComboBox', () => {
  beforeEach(() => {
    searchAirportsMock.mockReset()
    searchAirportsMock.mockResolvedValue(success([CDG, LHR]))
  })

  it('does not call the service on mount', () => {
    const { result } = renderHook(() => useAirportComboBox(), {
      wrapper: createWrapper(),
    })

    expect(searchAirportsMock).not.toHaveBeenCalled()
    expect(result.current.loadError).toBe(false)
    expect(result.current.isBusy).toBe(false)
  })

  it('calls the service on the first valid search', async () => {
    const { result } = renderHook(() => useAirportComboBox(), {
      wrapper: createWrapper(),
    })

    act(() => result.current.handleInputValueChange('pa'))

    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))
    expect(searchAirportsMock).toHaveBeenCalledWith('pa')
  })

  it('ignores stale search responses', async () => {
    type SearchResult = Result<
      Airport[],
      AirportSearchService.SearchAirportsError
    >
    let resolveFirstSearch: ((result: SearchResult) => void) | undefined

    searchAirportsMock
      .mockImplementationOnce(
        () =>
          new Promise<SearchResult>((resolve) => {
            resolveFirstSearch = resolve
          })
      )
      .mockResolvedValueOnce(success([LHR]))

    const { result } = renderHook(() => useAirportComboBox(), {
      wrapper: createWrapper(),
    })

    // This first search is overwritten by the second one
    act(() => result.current.handleInputValueChange('pa'))
    act(() => result.current.handleInputValueChange('paris'))

    await waitFor(() => expect(result.current.results).toEqual([LHR]))

    await act(async () => {
      resolveFirstSearch?.(success([CDG]))
      await Promise.resolve()
    })

    expect(result.current.results).toEqual([LHR])
  })

  it('clears results when the input goes back to the selected label', async () => {
    const { result } = renderHook(() => useAirportComboBox(), {
      wrapper: createWrapper(),
    })

    act(() => result.current.handleValueChange(CDG))
    act(() => result.current.handleInputValueChange('lond'))

    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))

    act(() => result.current.handleInputValueChange(getAirportLabel(CDG)))

    expect(result.current.results).toEqual([])
    expect(result.current.canSearch).toBe(false)
    expect(result.current.isBusy).toBe(false)
  })

  it('clears results without searching when the input is emptied', async () => {
    const { result } = renderHook(() => useAirportComboBox(), {
      wrapper: createWrapper(),
    })

    act(() => result.current.handleInputValueChange('paris'))
    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))

    act(() => result.current.handleInputValueChange(''))

    expect(result.current.results).toEqual([])
    expect(result.current.canSearch).toBe(false)
    expect(result.current.isBusy).toBe(false)
    expect(searchAirportsMock).toHaveBeenCalledTimes(1)
  })

  it('restores the selected label when the popup closes', () => {
    const { result } = renderHook(() => useAirportComboBox(), {
      wrapper: createWrapper(),
    })

    act(() => result.current.handleValueChange(CDG))
    act(() => result.current.handleInputValueChange('lond'))

    expect(result.current.inputValue).toBe('lond')

    act(() => result.current.handleOpenChange(false))

    expect(result.current.inputValue).toBe(getAirportLabel(CDG))
    expect(result.current.canSearch).toBe(false)
  })

  it('shows only the selected airport when the popup opens with a selected airport', () => {
    const { result } = renderHook(
      () => useAirportComboBox({ defaultValue: CDG }),
      { wrapper: createWrapper() }
    )

    act(() => result.current.handleOpenChange(true))

    expect(result.current.results).toEqual([CDG])
  })

  it('sets loadError when the library cannot be loaded', async () => {
    searchAirportsMock.mockResolvedValueOnce(
      failure(new AirportDataLoadError(new Error('Import failed')))
    )

    const { result } = renderHook(() => useAirportComboBox(), {
      wrapper: createWrapper(),
    })

    act(() => result.current.handleOpenChange(true))
    expect(result.current.isOpen).toBe(true)

    act(() => result.current.handleInputValueChange('pa'))

    await waitFor(() => expect(result.current.loadError).toBe(true))
    expect(result.current.isOpen).toBe(true)
    expect(result.current.results).toEqual([])
    expect(result.current.isBusy).toBe(false)
  })

  it('clears loadError and retries on a new search attempt', async () => {
    searchAirportsMock
      .mockResolvedValueOnce(
        failure(new AirportDataLoadError(new Error('Import failed')))
      )
      .mockResolvedValueOnce(success([CDG]))

    const { result } = renderHook(() => useAirportComboBox(), {
      wrapper: createWrapper(),
    })

    act(() => result.current.handleInputValueChange('pa'))
    await waitFor(() => expect(result.current.loadError).toBe(true))

    act(() => result.current.handleInputValueChange('paris'))

    await waitFor(() => expect(result.current.loadError).toBe(false))
    await waitFor(() => expect(result.current.results).toEqual([CDG]))
    expect(searchAirportsMock).toHaveBeenCalledTimes(2)
  })

  it('keeps loadError false when a search fails for another reason', async () => {
    searchAirportsMock.mockResolvedValueOnce(
      failure(new AirportSearchError(new Error('Search failed')))
    )

    const { result } = renderHook(() => useAirportComboBox(), {
      wrapper: createWrapper(),
    })

    act(() => result.current.handleInputValueChange('pa'))

    await waitFor(() => expect(result.current.isBusy).toBe(false))
    expect(result.current.results).toEqual([])
    expect(result.current.loadError).toBe(false)
  })
})
