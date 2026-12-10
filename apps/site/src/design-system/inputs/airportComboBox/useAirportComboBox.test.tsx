import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAirportLabel, type AirportOption } from './airportHelpers'
import { useAirportComboBox } from './useAirportComboBox'

const { searchMock, getAirportsByCityMock, getAirportsByCityCodeMock } =
  vi.hoisted(() => ({
    searchMock: vi.fn(),
    getAirportsByCityMock: vi.fn(),
    getAirportsByCityCodeMock: vi.fn(),
  }))

vi.mock('airport-data-js/lite', () => ({
  search: searchMock,
  getAirportsByCity: getAirportsByCityMock,
  getAirportsByCityCode: getAirportsByCityCodeMock,
}))

const CDG: AirportOption = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
}

const LHR: AirportOption = {
  iata: 'LHR',
  airport: 'London Heathrow Airport',
  city: 'London',
  country_code: 'GB',
}

const ORY: AirportOption = {
  iata: 'ORY',
  airport: 'Paris Orly Airport',
  city: 'Paris',
  country_code: 'FR',
}

describe('useAirportComboBox', () => {
  beforeEach(() => {
    searchMock.mockReset()
    searchMock.mockResolvedValue([CDG, LHR])
    getAirportsByCityMock.mockReset()
    getAirportsByCityMock.mockResolvedValue([])
    getAirportsByCityCodeMock.mockReset()
    getAirportsByCityCodeMock.mockResolvedValue([])
  })

  it('starts in loading state and becomes ready after the lazy import', async () => {
    const { result } = renderHook(() => useAirportComboBox())

    expect(result.current.status).toBe('loading')
    expect(searchMock).not.toHaveBeenCalled()

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(searchMock).not.toHaveBeenCalled()
  })

  it('does not search queries shorter than 2 characters', async () => {
    const { result } = renderHook(() => useAirportComboBox())

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleInputValueChange('p'))

    expect(result.current.canSearch).toBe(false)
    expect(searchMock).not.toHaveBeenCalled()
  })

  it('searches with the configured limit once 2 characters are typed', async () => {
    const { result } = renderHook(() => useAirportComboBox({ limit: 5 }))

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleInputValueChange('paris'))

    await waitFor(() =>
      expect(searchMock).toHaveBeenCalledWith('paris', { limit: 5 })
    )
    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))
  })

  it('ignores stale search responses', async () => {
    let resolveFirstSearch: ((airports: AirportOption[]) => void) | undefined

    searchMock
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstSearch = resolve
          })
      )
      .mockResolvedValueOnce([LHR])

    const { result } = renderHook(() => useAirportComboBox())

    await waitFor(() => expect(result.current.status).toBe('ready'))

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

    await waitFor(() => expect(result.current.status).toBe('ready'))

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

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleInputValueChange('paris'))
    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))

    act(() => result.current.handleInputValueChange(''))

    expect(result.current.results).toEqual([])
    expect(result.current.canSearch).toBe(false)
    expect(result.current.isBusy).toBe(false)
    expect(searchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps the selected airport until another one is selected', async () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useAirportComboBox({ onChange }))

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleValueChange(CDG))

    expect(result.current.selectedAirport).toEqual(CDG)
    expect(result.current.inputValue).toBe(getAirportLabel(CDG))
    expect(onChange).toHaveBeenCalledWith(CDG)

    act(() => result.current.handleValueChange(null))

    expect(result.current.selectedAirport).toEqual(CDG)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('restores the selected label when the popup closes', async () => {
    const { result } = renderHook(() => useAirportComboBox())

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleValueChange(CDG))
    act(() => result.current.handleInputValueChange('lond'))

    expect(result.current.inputValue).toBe('lond')

    act(() => result.current.handleOpenChange(false))

    expect(result.current.inputValue).toBe(getAirportLabel(CDG))
    expect(result.current.canSearch).toBe(false)
  })

  it('shows the last search results again when the popup reopens', async () => {
    const { result } = renderHook(() => useAirportComboBox())

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleInputValueChange('paris'))

    await waitFor(() => expect(result.current.results).toEqual([CDG, LHR]))

    act(() => result.current.handleValueChange(CDG))
    act(() => result.current.handleOpenChange(false))
    act(() => result.current.handleOpenChange(true))

    expect(result.current.results).toEqual([CDG, LHR])
  })

  it('falls back to city airports when no search snapshot exists', async () => {
    getAirportsByCityMock.mockResolvedValue([ORY])

    const { result } = renderHook(() =>
      useAirportComboBox({ defaultValue: CDG })
    )

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleOpenChange(true))

    expect(result.current.results).toEqual([CDG])

    await waitFor(() =>
      expect(getAirportsByCityMock).toHaveBeenCalledWith('Paris')
    )
    await waitFor(() => expect(result.current.results).toEqual([CDG, ORY]))
  })

  it('falls back to the city code when the city is empty', async () => {
    const airportWithoutCity = { ...CDG, city: '', city_code: 'PAR' }
    getAirportsByCityCodeMock.mockResolvedValue([ORY])

    const { result } = renderHook(() =>
      useAirportComboBox({ defaultValue: airportWithoutCity })
    )

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleOpenChange(true))

    await waitFor(() =>
      expect(getAirportsByCityCodeMock).toHaveBeenCalledWith('PAR')
    )
    await waitFor(() =>
      expect(result.current.results).toEqual([airportWithoutCity, ORY])
    )
    expect(getAirportsByCityMock).not.toHaveBeenCalled()
  })

  it('uses defaultValue as the initial selection and ignores later changes', () => {
    const { result, rerender } = renderHook(
      ({ defaultValue }) => useAirportComboBox({ defaultValue }),
      { initialProps: { defaultValue: CDG } }
    )

    expect(result.current.selectedAirport).toEqual(CDG)
    expect(result.current.inputValue).toBe(getAirportLabel(CDG))

    rerender({ defaultValue: LHR })

    expect(result.current.selectedAirport).toEqual(CDG)
    expect(result.current.inputValue).toBe(getAirportLabel(CDG))
  })

  it('enters the error state and recovers on retry', async () => {
    vi.resetModules()
    const failingImport = { value: true }

    vi.doMock('airport-data-js/lite', () => {
      if (failingImport.value) {
        throw new Error('Airport data import failed')
      }

      return { search: searchMock }
    })

    const { useAirportComboBox: useIsolatedHook } =
      await import('./useAirportComboBox')
    const { result } = renderHook(() => useIsolatedHook())

    await waitFor(() => expect(result.current.status).toBe('error'))

    failingImport.value = false
    act(() => result.current.retry())

    await waitFor(() => expect(result.current.status).toBe('ready'))

    vi.doUnmock('airport-data-js/lite')
  })
})
