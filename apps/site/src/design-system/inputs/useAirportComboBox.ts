'use client'

import type { Airport, SearchOptions } from 'airport-data-js/lite'
import { useCallback, useEffect, useRef, useState } from 'react'

export interface AirportOption {
  iata: string
  airport: string
  city: string
  country_code: string
  city_code?: string
}

type AirportSearch = (
  query?: string,
  options?: SearchOptions
) => Promise<Airport[]>

interface AirportDataModule {
  search: AirportSearch
  getAirportsByCity: (city?: string) => Promise<Airport[]>
  getAirportsByCityCode: (cityCode?: string) => Promise<Airport[]>
}

type Status = 'loading' | 'ready' | 'error'

interface UseAirportComboBoxOptions {
  defaultValue?: AirportOption | null
  onChange?: (airport: AirportOption) => void
  limit?: number
}

export const getAirportLabel = (airport: AirportOption) =>
  `${airport.iata} — ${airport.airport}`

const getAirportDescription = (airport: AirportOption) => {
  const city = airport.city ? ` · ${airport.city}` : ''
  const country = airport.country_code ? ` (${airport.country_code})` : ''
  return `${city}${country}`
}

export const getAirportDescriptionLabel = (airport: AirportOption) =>
  `${airport.iata} · ${airport.airport}${getAirportDescription(airport)}`

const toAirportOption = (airport: Airport): AirportOption => ({
  iata: airport.iata,
  airport: airport.airport,
  city: airport.city,
  country_code: airport.country_code,
  city_code: airport.city_code,
})

const isSearchable = (query: string) => query.trim().length >= 2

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
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<AirportOption[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [open, setOpen] = useState(false)

  const importPromiseRef = useRef<Promise<AirportDataModule> | null>(null)
  const moduleRef = useRef<AirportDataModule | null>(null)
  const selectedAirportRef = useRef<AirportOption | null>(defaultValue)
  const onChangeRef = useRef(onChange)
  const requestIdRef = useRef(0)
  const contextRequestIdRef = useRef(0)
  const resultsRef = useRef<AirportOption[]>([])
  const selectionResultsRef = useRef<AirportOption[] | null>(null)
  const cityCacheRef = useRef(new Map<string, AirportOption[]>())
  const openRef = useRef(false)
  const queryRef = useRef('')

  const updateResults = useCallback((nextResults: AirportOption[]) => {
    resultsRef.current = nextResults
    setResults(nextResults)
  }, [])

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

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

    if (!isSearchable(query)) return

    let cancelled = false
    const requestId = ++requestIdRef.current

    airportData
      .search(query, { limit })
      .then((airports) => {
        if (cancelled || requestId !== requestIdRef.current) return
        updateResults(airports.map(toAirportOption))
        setIsSearching(false)
      })
      .catch(() => {
        if (cancelled || requestId !== requestIdRef.current) return
        updateResults([])
        setIsSearching(false)
      })

    return () => {
      cancelled = true
    }
  }, [limit, query, status, updateResults])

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

        cityCacheRef.current.set(airport.iata, uniqueResults)

        if (
          requestId !== contextRequestIdRef.current ||
          !openRef.current ||
          queryRef.current !== '' ||
          selectedAirportRef.current?.iata !== airport.iata
        ) {
          return
        }

        updateResults(uniqueResults)
      } catch {
        cityCacheRef.current.set(airport.iata, [airport])
      }
    },
    [updateResults]
  )

  useEffect(() => {
    if (status !== 'ready' || !open) return

    const selected = selectedAirportRef.current
    if (!selected) return
    if (
      selectionResultsRef.current?.some(
        (result) => result.iata === selected.iata
      )
    ) {
      return
    }
    if (cityCacheRef.current.has(selected.iata)) return

    void loadCityContext(selected)
  }, [loadCityContext, open, status])

  const handleValueChange = useCallback(
    (airport: AirportOption | null) => {
      if (!airport) return

      const snapshot = resultsRef.current.some(
        (result) => result.iata === airport.iata
      )
        ? resultsRef.current
        : [airport]

      selectionResultsRef.current = snapshot
      updateResults(snapshot)
      selectedAirportRef.current = airport
      setSelectedAirport(airport)
      setInputValue(getAirportLabel(airport))
      queryRef.current = ''
      setQuery('')
      setIsSearching(false)
      onChangeRef.current?.(airport)
    },
    [updateResults]
  )

  const handleInputValueChange = useCallback(
    (nextValue: string) => {
      queryRef.current = nextValue
      setInputValue(nextValue)

      if (
        selectedAirportRef.current &&
        nextValue === getAirportLabel(selectedAirportRef.current)
      ) {
        queryRef.current = ''
        setQuery('')
        return
      }

      setQuery(nextValue)

      if (isSearchable(nextValue)) {
        setIsSearching(true)
      } else {
        updateResults([])
        setIsSearching(false)
      }
    },
    [updateResults]
  )

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      openRef.current = nextOpen
      setOpen(nextOpen)

      if (!nextOpen) {
        setInputValue(
          selectedAirportRef.current
            ? getAirportLabel(selectedAirportRef.current)
            : ''
        )
        queryRef.current = ''
        setQuery('')
        setIsSearching(false)
        return
      }

      const selected = selectedAirportRef.current

      if (!selected) {
        updateResults([])
        return
      }

      const snapshot = selectionResultsRef.current

      if (snapshot?.some((result) => result.iata === selected.iata)) {
        updateResults(snapshot)
        return
      }

      const cached = cityCacheRef.current.get(selected.iata)

      if (cached) {
        updateResults(cached)
        return
      }

      updateResults([selected])
    },
    [updateResults]
  )

  const handleInputBlur = useCallback(() => {
    setInputValue(
      selectedAirportRef.current
        ? getAirportLabel(selectedAirportRef.current)
        : ''
    )
    queryRef.current = ''
    setQuery('')
  }, [])

  const retry = useCallback(() => {
    importPromiseRef.current = null
    moduleRef.current = null
    contextRequestIdRef.current += 1
    setStatus('loading')
    updateResults([])
    setIsSearching(false)
    setReloadCount((count) => count + 1)
  }, [updateResults])

  return {
    status,
    isBusy: status === 'loading' || isSearching,
    canSearch: isSearchable(query),
    inputValue,
    results,
    selectedAirport,
    open,
    handleOpenChange,
    handleInputValueChange,
    handleValueChange,
    handleInputBlur,
    retry,
  }
}
