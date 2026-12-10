'use client'

import type * as AirportData from 'airport-data-js/lite'
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  getAirportLabel,
  getSearchQuery,
  toAirportOption,
  type AirportOption,
} from './airportHelpers'

type Status = 'loading' | 'ready' | 'error'

interface UseAirportComboBoxOptions {
  defaultValue?: AirportOption | null
  onChange?: (airport: AirportOption) => void
  limit?: number
}

export function useAirportComboBox({
  defaultValue = null,
  onChange,
  limit = 10,
}: UseAirportComboBoxOptions = {}) {
  const [status, setStatus] = useState<Status>('loading')
  const [reloadCount, setReloadCount] = useState(0)
  const [selectedAirport, setSelectedAirport] = useState<AirportOption | null>(
    defaultValue
  )
  const [inputValue, setInputValue] = useState(() =>
    defaultValue ? getAirportLabel(defaultValue) : ''
  )
  const [results, setResults] = useState<AirportOption[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [open, setOpen] = useState(false)

  const importPromiseRef = useRef<Promise<typeof AirportData> | null>(null)
  const moduleRef = useRef<typeof AirportData | null>(null)
  const selectedAirportRef = useRef<AirportOption | null>(defaultValue)
  const contextRequestIdRef = useRef(0)
  const resultsCacheRef = useRef(new Map<string, AirportOption[]>())
  const openRef = useRef(false)
  const inputValueRef = useRef(
    defaultValue ? getAirportLabel(defaultValue) : ''
  )

  useEffect(() => {
    let cancelled = false

    importPromiseRef.current ??= import('airport-data-js/lite')

    importPromiseRef.current
      .then((airportData) => {
        if (cancelled) return
        moduleRef.current = airportData
        setStatus('ready')
      })
      .catch(() => {
        if (cancelled) return
        importPromiseRef.current = null
        moduleRef.current = null
        openRef.current = false
        setStatus('error')
        setOpen(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadCount])

  useEffect(() => {
    const airportData = moduleRef.current
    if (status !== 'ready' || !airportData) return

    const searchQuery = getSearchQuery(inputValue, selectedAirport)
    if (!searchQuery) return

    let cancelled = false

    airportData
      .search(searchQuery, { limit })
      .then((airports) => {
        if (cancelled) return
        setResults(airports.map(toAirportOption))
        setIsSearching(false)
      })
      .catch(() => {
        if (cancelled) return
        setResults([])
        setIsSearching(false)
      })

    return () => {
      cancelled = true
    }
  }, [inputValue, limit, selectedAirport, status])

  const isEditingInput = useCallback(() => {
    const selected = selectedAirportRef.current
    if (inputValueRef.current === '') return false

    return inputValueRef.current !== (selected ? getAirportLabel(selected) : '')
  }, [])

  const loadCityContext = useCallback(
    async (airport: AirportOption) => {
      const airportData = moduleRef.current
      if (!airportData) return

      const requestId = ++contextRequestIdRef.current

      try {
        let airports = airport.city
          ? await airportData.getAirportsByCity(airport.city)
          : []

        if (airports.length === 0 && airport.city_code) {
          airports = await airportData.getAirportsByCityCode(airport.city_code)
        }

        const cityResults = airports.map(toAirportOption)
        const withSelected = cityResults.some(
          (result) => result.iata === airport.iata
        )
          ? cityResults
          : [airport, ...cityResults]
        const uniqueResults = withSelected.filter(
          (result, index, list) =>
            list.findIndex((candidate) => candidate.iata === result.iata) ===
            index
        )

        resultsCacheRef.current.set(airport.iata, uniqueResults)

        if (
          requestId !== contextRequestIdRef.current ||
          !openRef.current ||
          isEditingInput() ||
          selectedAirportRef.current?.iata !== airport.iata
        ) {
          return
        }

        setResults(uniqueResults)
      } catch {
        resultsCacheRef.current.set(airport.iata, [airport])
      }
    },
    [isEditingInput]
  )

  useEffect(() => {
    if (status !== 'ready' || !open) return

    const selected = selectedAirportRef.current
    if (!selected) return
    if (resultsCacheRef.current.has(selected.iata)) return

    void loadCityContext(selected)
  }, [loadCityContext, open, status])

  const restoreSelectedLabel = useCallback(() => {
    const label = selectedAirportRef.current
      ? getAirportLabel(selectedAirportRef.current)
      : ''
    inputValueRef.current = label
    setInputValue(label)
  }, [])

  const handleValueChange = useCallback(
    (airport: AirportOption | null) => {
      if (!airport) return

      const snapshot = results.some((result) => result.iata === airport.iata)
        ? results
        : [airport]

      resultsCacheRef.current.set(airport.iata, snapshot)
      setResults(snapshot)
      selectedAirportRef.current = airport
      setSelectedAirport(airport)
      restoreSelectedLabel()
      setIsSearching(false)
      onChange?.(airport)
    },
    [onChange, results, restoreSelectedLabel]
  )

  const handleInputValueChange = useCallback((nextValue: string) => {
    inputValueRef.current = nextValue
    setInputValue(nextValue)

    const searchQuery = getSearchQuery(nextValue, selectedAirportRef.current)

    if (!searchQuery) {
      setResults([])
      setIsSearching(false)
      return
    }

    setIsSearching(true)
  }, [])

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      openRef.current = nextOpen
      setOpen(nextOpen)

      if (!nextOpen) {
        restoreSelectedLabel()
        setIsSearching(false)
        return
      }

      const selected = selectedAirportRef.current

      if (!selected) {
        setResults([])
        return
      }

      setResults(resultsCacheRef.current.get(selected.iata) ?? [selected])
    },
    [restoreSelectedLabel]
  )

  const retry = useCallback(() => {
    importPromiseRef.current = null
    moduleRef.current = null
    contextRequestIdRef.current += 1
    setStatus('loading')
    setResults([])
    setIsSearching(false)
    setReloadCount((count) => count + 1)
  }, [])

  return {
    status,
    isBusy: status === 'loading' || isSearching,
    canSearch: getSearchQuery(inputValue, selectedAirport) !== '',
    inputValue,
    results,
    selectedAirport,
    open,
    handleOpenChange,
    handleInputValueChange,
    handleValueChange,
    handleInputBlur: restoreSelectedLabel,
    retry,
  }
}
