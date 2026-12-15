import type * as AirportSearchService from '@/services/airports/airport-search'
import { AirportDataLoadError } from '@/services/airports/airport-search'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CDG, LHR, ORY } from '../__tests__/fixtures'
import { getAirportLabel, type AirportOption } from './airportHelpers'
import { useAirportComboBox } from './useAirportComboBox'

const { searchAirportsMock, getCityAirportsMock } = vi.hoisted(() => ({
  searchAirportsMock: vi.fn(),
  getCityAirportsMock: vi.fn(),
}))

vi.mock('@/services/airports/airport-search', async (importOriginal) => {
  const actual = await importOriginal<typeof AirportSearchService>()
  return {
    ...actual,
    searchAirports: searchAirportsMock,
    getCityAirports: getCityAirportsMock,
  }
})

describe('useAirportComboBox', () => {
  beforeEach(() => {
    searchAirportsMock.mockReset()
    searchAirportsMock.mockResolvedValue([CDG, LHR])
    getCityAirportsMock.mockReset()
    getCityAirportsMock.mockResolvedValue([])
  })

  it('does not call the service on mount', () => {
    const { result } = renderHook(() => useAirportComboBox())

    expect(searchAirportsMock).not.toHaveBeenCalled()
    expect(getCityAirportsMock).not.toHaveBeenCalled()
    expect(result.current.loadError).toBe(false)
    expect(result.current.isBusy).toBe(false)
  })

  it('calls the service on the first valid search', async () => {
    const { result } = renderHook(() => useAirportComboBox())

    act(() => result.current.handleInputValueChange('pa'))

    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))
    expect(searchAirportsMock).toHaveBeenCalledWith('pa', { limit: 10 })
  })

  it('ignores stale search responses', async () => {
    let resolveFirstSearch: ((airports: AirportOption[]) => void) | undefined

    searchAirportsMock
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstSearch = resolve
          })
      )
      .mockResolvedValueOnce([LHR])

    const { result } = renderHook(() => useAirportComboBox())

    act(() => result.current.handleInputValueChange('pa'))
    act(() => result.current.handleInputValueChange('paris'))

    await waitFor(() => expect(result.current.results).toEqual([LHR]))

    await act(async () => {
      resolveFirstSearch?.([CDG])
      await Promise.resolve()
    })

    expect(result.current.results).toEqual([LHR])
  })

  it('clears results when the input goes back to the selected label', async () => {
    const { result } = renderHook(() => useAirportComboBox())

    act(() => result.current.handleValueChange(CDG))
    act(() => result.current.handleInputValueChange('lond'))

    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))

    act(() => result.current.handleInputValueChange(getAirportLabel(CDG)))

    expect(result.current.results).toEqual([])
    expect(result.current.canSearch).toBe(false)
    expect(result.current.isBusy).toBe(false)
  })

  it('clears results without searching when the input is emptied', async () => {
    const { result } = renderHook(() => useAirportComboBox())

    act(() => result.current.handleInputValueChange('paris'))
    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))

    act(() => result.current.handleInputValueChange(''))

    expect(result.current.results).toEqual([])
    expect(result.current.canSearch).toBe(false)
    expect(result.current.isBusy).toBe(false)
    expect(searchAirportsMock).toHaveBeenCalledTimes(1)
  })

  it('restores the selected label when the popup closes', () => {
    const { result } = renderHook(() => useAirportComboBox())

    act(() => result.current.handleValueChange(CDG))
    act(() => result.current.handleInputValueChange('lond'))

    expect(result.current.inputValue).toBe('lond')

    act(() => result.current.handleOpenChange(false))

    expect(result.current.inputValue).toBe(getAirportLabel(CDG))
    expect(result.current.canSearch).toBe(false)
  })

  it('loads city airports when the popup opens with a selected airport', async () => {
    getCityAirportsMock.mockResolvedValue([ORY])

    const { result } = renderHook(() =>
      useAirportComboBox({ defaultValue: CDG })
    )

    act(() => result.current.handleOpenChange(true))

    await waitFor(() => expect(result.current.results).toEqual([CDG, ORY]))
    expect(getCityAirportsMock).toHaveBeenCalledWith({
      city: 'Paris',
      cityCode: undefined,
    })
  })

  it('passes the selected airport city code to the service', async () => {
    const airportWithoutCity = { ...CDG, city: '', city_code: 'PAR' }
    getCityAirportsMock.mockResolvedValue([ORY])

    const { result } = renderHook(() =>
      useAirportComboBox({ defaultValue: airportWithoutCity })
    )

    act(() => result.current.handleOpenChange(true))

    await waitFor(() =>
      expect(result.current.results).toEqual([airportWithoutCity, ORY])
    )
    expect(getCityAirportsMock).toHaveBeenCalledWith({
      city: '',
      cityCode: 'PAR',
    })
  })

  it('ignores a city response arriving after the user starts typing', async () => {
    let resolveCity: ((airports: AirportOption[]) => void) | undefined
    getCityAirportsMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCity = resolve
        })
    )

    const { result } = renderHook(() =>
      useAirportComboBox({ defaultValue: CDG })
    )

    act(() => result.current.handleOpenChange(true))
    await waitFor(() =>
      expect(getCityAirportsMock).toHaveBeenCalledWith({
        city: 'Paris',
        cityCode: undefined,
      })
    )

    act(() => result.current.handleInputValueChange('lond'))
    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))

    await act(async () => {
      resolveCity?.([ORY])
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(result.current.results).toEqual([CDG, LHR])
  })

  it('ignores a city response arriving after the popup closes', async () => {
    let resolveCity: ((airports: AirportOption[]) => void) | undefined
    getCityAirportsMock
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveCity = resolve
          })
      )
      .mockImplementationOnce(
        () => new Promise<AirportOption[]>(() => undefined)
      )

    const { result } = renderHook(() =>
      useAirportComboBox({ defaultValue: CDG })
    )

    act(() => result.current.handleOpenChange(true))
    await waitFor(() =>
      expect(getCityAirportsMock).toHaveBeenCalledWith({
        city: 'Paris',
        cityCode: undefined,
      })
    )

    act(() => result.current.handleOpenChange(false))

    await act(async () => {
      resolveCity?.([ORY])
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(result.current.results).toEqual([])

    act(() => result.current.handleOpenChange(true))
    expect(result.current.results).toEqual([CDG])
  })

  it('sets loadError and closes the popup when the library cannot be loaded', async () => {
    searchAirportsMock.mockRejectedValueOnce(
      new AirportDataLoadError(new Error('Import failed'))
    )

    const { result } = renderHook(() => useAirportComboBox())

    act(() => result.current.handleOpenChange(true))
    expect(result.current.open).toBe(true)

    act(() => result.current.handleInputValueChange('pa'))

    await waitFor(() => expect(result.current.loadError).toBe(true))
    expect(result.current.open).toBe(false)
    expect(result.current.results).toEqual([])
    expect(result.current.isBusy).toBe(false)
  })

  it('clears loadError and retries on a new search attempt', async () => {
    searchAirportsMock
      .mockRejectedValueOnce(
        new AirportDataLoadError(new Error('Import failed'))
      )
      .mockResolvedValueOnce([CDG])

    const { result } = renderHook(() => useAirportComboBox())

    act(() => result.current.handleInputValueChange('pa'))
    await waitFor(() => expect(result.current.loadError).toBe(true))

    act(() => result.current.handleInputValueChange('paris'))

    await waitFor(() => expect(result.current.loadError).toBe(false))
    await waitFor(() => expect(result.current.results).toEqual([CDG]))
    expect(searchAirportsMock).toHaveBeenCalledTimes(2)
  })

  it('keeps loadError false when a search fails for another reason', async () => {
    searchAirportsMock.mockRejectedValueOnce(new Error('Search failed'))

    const { result } = renderHook(() => useAirportComboBox())

    act(() => result.current.handleInputValueChange('pa'))

    await waitFor(() => expect(result.current.isBusy).toBe(false))
    expect(result.current.results).toEqual([])
    expect(result.current.loadError).toBe(false)
  })
})
