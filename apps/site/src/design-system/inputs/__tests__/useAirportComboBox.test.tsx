import { act, renderHook, waitFor } from '@testing-library/react'
import type { FocusEvent, MouseEvent } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getAirportLabel,
  useAirportComboBox,
  type AirportOption,
} from '../useAirportComboBox'

const { searchMock } = vi.hoisted(() => ({
  searchMock: vi.fn(),
}))

vi.mock('airport-data-js/lite', () => ({
  search: searchMock,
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

describe('useAirportComboBox', () => {
  beforeEach(() => {
    searchMock.mockReset()
    searchMock.mockResolvedValue([CDG, LHR])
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

  it('selects the displayed label on focus and mouse up', async () => {
    const { result } = renderHook(() => useAirportComboBox())

    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.handleValueChange(CDG))

    const input = document.createElement('input')
    input.value = getAirportLabel(CDG)
    document.body.appendChild(input)
    const selectSpy = vi.spyOn(input, 'select')

    act(() =>
      result.current.handleInputFocus({
        currentTarget: input,
      } as unknown as FocusEvent<HTMLInputElement>)
    )
    expect(selectSpy).toHaveBeenCalledTimes(1)

    const preventDefault = vi.fn()
    act(() =>
      result.current.handleInputMouseUp({
        currentTarget: input,
        preventDefault,
      } as unknown as MouseEvent<HTMLInputElement>)
    )
    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(selectSpy).toHaveBeenCalledTimes(2)

    input.remove()
  })

  it('does not select text when the input does not display the selected label', async () => {
    const { result } = renderHook(() => useAirportComboBox())

    await waitFor(() => expect(result.current.status).toBe('ready'))

    const input = document.createElement('input')
    input.value = 'lond'
    document.body.appendChild(input)
    const selectSpy = vi.spyOn(input, 'select')

    act(() =>
      result.current.handleInputFocus({
        currentTarget: input,
      } as unknown as FocusEvent<HTMLInputElement>)
    )

    expect(selectSpy).not.toHaveBeenCalled()
    input.remove()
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
      await import('../useAirportComboBox')
    const { result } = renderHook(() => useIsolatedHook())

    await waitFor(() => expect(result.current.status).toBe('error'))

    failingImport.value = false
    act(() => result.current.retry())

    await waitFor(() => expect(result.current.status).toBe('ready'))

    vi.doUnmock('airport-data-js/lite')
  })
})
