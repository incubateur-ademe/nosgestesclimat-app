'use client'

import type { Airport, SearchOptions } from 'airport-data-js/lite'
import type { FocusEvent, MouseEvent } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'

export interface AirportOption {
  iata: string
  airport: string
  city: string
  country_code: string
}

type AirportSearch = (
  query?: string,
  options?: SearchOptions
) => Promise<Airport[]>

interface AirportDataModule {
  search: AirportSearch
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
  const searchRef = useRef<AirportSearch | null>(null)
  const selectedAirportRef = useRef<AirportOption | null>(defaultValue)
  const onChangeRef = useRef(onChange)
  const requestIdRef = useRef(0)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    let cancelled = false

    importPromiseRef.current ??= import('airport-data-js/lite').then(
      (module) => ({ search: module.search })
    )

    importPromiseRef.current
      .then((module) => {
        if (cancelled) return
        searchRef.current = module.search
        setStatus('ready')
      })
      .catch(() => {
        if (cancelled) return
        importPromiseRef.current = null
        searchRef.current = null
        setStatus('error')
        setOpen(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadCount])

  useEffect(() => {
    if (status !== 'ready' || !searchRef.current) return

    if (!isSearchable(query)) return

    let cancelled = false
    const requestId = ++requestIdRef.current

    searchRef
      .current(query, { limit })
      .then((airports) => {
        if (cancelled || requestId !== requestIdRef.current) return
        setResults(airports.map(toAirportOption))
        setIsSearching(false)
      })
      .catch(() => {
        if (cancelled || requestId !== requestIdRef.current) return
        setResults([])
        setIsSearching(false)
      })

    return () => {
      cancelled = true
    }
  }, [limit, query, status])

  const handleValueChange = useCallback((airport: AirportOption | null) => {
    if (!airport) return

    selectedAirportRef.current = airport
    setSelectedAirport(airport)
    setInputValue(getAirportLabel(airport))
    setQuery('')
    setResults([])
    setIsSearching(false)
    onChangeRef.current?.(airport)
  }, [])

  const handleInputValueChange = useCallback((nextValue: string) => {
    setInputValue(nextValue)

    if (
      selectedAirportRef.current &&
      nextValue === getAirportLabel(selectedAirportRef.current)
    ) {
      setQuery('')
      return
    }

    setQuery(nextValue)

    if (isSearchable(nextValue)) {
      setIsSearching(true)
    } else {
      setResults([])
      setIsSearching(false)
    }
  }, [])

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen)

    if (!nextOpen) {
      setInputValue(
        selectedAirportRef.current
          ? getAirportLabel(selectedAirportRef.current)
          : ''
      )
      setQuery('')
      setResults([])
      setIsSearching(false)
    }
  }, [])

  const selectDisplayedValue = (input: HTMLInputElement) => {
    if (
      selectedAirportRef.current &&
      input.value === getAirportLabel(selectedAirportRef.current)
    ) {
      input.select()
    }
  }

  const handleInputFocus = useCallback(
    (event: FocusEvent<HTMLInputElement>) => {
      selectDisplayedValue(event.currentTarget)
    },
    []
  )

  const handleInputMouseUp = useCallback(
    (event: MouseEvent<HTMLInputElement>) => {
      const input = event.currentTarget

      if (
        selectedAirportRef.current &&
        input.value === getAirportLabel(selectedAirportRef.current)
      ) {
        event.preventDefault()
        input.select()
      }
    },
    []
  )

  const handleInputBlur = useCallback(() => {
    setInputValue(
      selectedAirportRef.current
        ? getAirportLabel(selectedAirportRef.current)
        : ''
    )
    setQuery('')
  }, [])

  const retry = useCallback(() => {
    importPromiseRef.current = null
    searchRef.current = null
    setStatus('loading')
    setResults([])
    setIsSearching(false)
    setReloadCount((count) => count + 1)
  }, [])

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
    handleInputFocus,
    handleInputMouseUp,
    handleInputBlur,
    retry,
  }
}
