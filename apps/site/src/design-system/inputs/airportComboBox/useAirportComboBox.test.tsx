import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CDG, LHR, ORY } from '../__tests__/fixtures'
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

  it('ignores a city response arriving after the user starts typing', async () => {
    let resolveCity: ((airports: AirportOption[]) => void) | undefined
    getAirportsByCityMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCity = resolve
        })
    )

    const { result } = renderHook(() =>
      useAirportComboBox({ defaultValue: CDG })
    )

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleOpenChange(true))
    await waitFor(() =>
      expect(getAirportsByCityMock).toHaveBeenCalledWith('Paris')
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
    getAirportsByCityMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCity = resolve
        })
    )

    const { result } = renderHook(() =>
      useAirportComboBox({ defaultValue: CDG })
    )

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleOpenChange(true))
    await waitFor(() =>
      expect(getAirportsByCityMock).toHaveBeenCalledWith('Paris')
    )

    act(() => result.current.handleOpenChange(false))

    await act(async () => {
      resolveCity?.([ORY])
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(result.current.results).toEqual([CDG])
  })
})
