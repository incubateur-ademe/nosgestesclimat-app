'use client'

import type * as AirportData from 'airport-data-js/lite'
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

import { useClientTranslation } from '@/hooks/useClientTranslation'

import {
  getAirportLabel,
  getSearchQuery,
  mapToAirportOption,
  type AirportOption,
} from './airportHelpers'

type AirportDataModule = typeof AirportData

type Status = 'loading' | 'ready' | 'error'

interface UseAirportComboBoxOptions {
  defaultValue?: AirportOption | null
  onChange?: (airport: AirportOption) => void
  limit?: number
  placeholder?: string
  helperText?: string
  error?: string
}

export function useAirportComboBox({
  defaultValue = null,
  onChange,
  limit = 10,
  placeholder,
  helperText,
  error,
}: UseAirportComboBoxOptions = {}) {
  const { t } = useClientTranslation()
  const id = useId()
  const inputId = `airport-combobox-${id}`
  const labelId = `airport-combobox-label-${id}`
  const helperTextId = `airport-combobox-helper-${id}`
  const errorId = `airport-combobox-error-${id}`
  const loadErrorId = `airport-combobox-load-error-${id}`

  const [selectedAirport, setSelectedAirport] = useState<AirportOption | null>(
    defaultValue
  )
  const [inputValue, setInputValue] = useState(() =>
    defaultValue ? getAirportLabel(defaultValue) : ''
  )
  const [open, setOpen] = useState(false)

  const selectedAirportRef = useRef<AirportOption | null>(defaultValue)
  const openRef = useRef(false)
  const inputValueRef = useRef(
    defaultValue ? getAirportLabel(defaultValue) : ''
  )

  const resultsCacheRef = useRef(new Map<string, AirportOption[]>())

  const contextRequestIdRef = useRef(0)

  const handleLoadError = useCallback(() => {
    openRef.current = false
    setOpen(false)
  }, [])

  const { status, moduleRef, reload } = useAirportDataModule(handleLoadError)

  const { results, setResults, isSearching, setIsSearching } = useAirportSearch(
    {
      inputValue,
      limit,
      moduleRef,
      selectedAirport,
      status,
    }
  )

  useAirportCityFallback({
    contextRequestIdRef,
    inputValueRef,
    moduleRef,
    open,
    openRef,
    resultsCacheRef,
    selectedAirportRef,
    setResults,
    status,
  })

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
    [onChange, results, restoreSelectedLabel, setResults, setIsSearching]
  )

  const handleInputValueChange = useCallback(
    (nextValue: string) => {
      inputValueRef.current = nextValue
      setInputValue(nextValue)

      const searchQuery = getSearchQuery(nextValue, selectedAirportRef.current)

      if (!searchQuery) {
        setResults([])
        setIsSearching(false)
        return
      }

      setIsSearching(true)
    },
    [setResults, setIsSearching]
  )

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
    [restoreSelectedLabel, setResults, setIsSearching]
  )

  const retry = useCallback(() => {
    contextRequestIdRef.current += 1
    setResults([])
    setIsSearching(false)
    reload()
  }, [reload, setResults, setIsSearching])

  const isBusy = status === 'loading' || isSearching
  const canSearch = getSearchQuery(inputValue, selectedAirport) !== ''

  const describedBy =
    [
      helperText ? helperTextId : null,
      error ? errorId : null,
      status === 'error' ? loadErrorId : null,
    ]
      .filter(Boolean)
      .join(' ') || undefined

  const emptyMessage = (() => {
    if (status === 'error') return null

    if (isBusy) {
      return t('airportComboBox.searching', 'Recherche…')
    }

    if (!canSearch) {
      return t(
        'airportComboBox.hint',
        'Saisir au moins 2 caractères pour rechercher un aéroport'
      )
    }

    return t('airportComboBox.noResults', 'Aucun aéroport trouvé')
  })()

  const placeholderText =
    placeholder ??
    t(
      'airportComboBox.placeholder',
      'Tapez une ville ou un code (ex. Paris, CDG)'
    )
  const loadErrorMessage = t(
    'airportComboBox.loadError',
    'Impossible de charger la liste des aéroports'
  )
  const retryLabel = t('airportComboBox.retry', 'Réessayer')

  return {
    status,
    isBusy,
    canSearch,
    inputValue,
    results,
    selectedAirport,
    open,
    handleOpenChange,
    handleInputValueChange,
    handleValueChange,
    handleInputBlur: restoreSelectedLabel,
    retry,
    inputId,
    labelId,
    helperTextId,
    errorId,
    loadErrorId,
    describedBy,
    emptyMessage,
    placeholderText,
    loadErrorMessage,
    retryLabel,
  }
}

/** Loads the airport dataset lazily and reports its availability. */
function useAirportDataModule(onError: () => void) {
  const [status, setStatus] = useState<Status>('loading')
  const [reloadCount, setReloadCount] = useState(0)

  const importPromiseRef = useRef<Promise<AirportDataModule> | null>(null)
  const moduleRef = useRef<AirportDataModule | null>(null)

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
        setStatus('error')
        onError()
      })

    return () => {
      cancelled = true
    }
  }, [onError, reloadCount])

  const reload = useCallback(() => {
    importPromiseRef.current = null
    moduleRef.current = null
    setStatus('loading')
    setReloadCount((count) => count + 1)
  }, [])

  return { status, moduleRef, reload }
}

/** Searches the dataset for the current input and exposes the result list. */
function useAirportSearch({
  inputValue,
  limit,
  moduleRef,
  selectedAirport,
  status,
}: {
  inputValue: string
  limit: number
  moduleRef: RefObject<AirportDataModule | null>
  selectedAirport: AirportOption | null
  status: Status
}) {
  const [results, setResults] = useState<AirportOption[]>([])
  const [isSearching, setIsSearching] = useState(false)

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
        setResults(airports.map(mapToAirportOption))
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
  }, [inputValue, limit, moduleRef, selectedAirport, status])

  return { results, setResults, isSearching, setIsSearching }
}

/** Loads the selected airport's city airports when the list opens uncached. */
function useAirportCityFallback({
  contextRequestIdRef,
  inputValueRef,
  moduleRef,
  open,
  openRef,
  resultsCacheRef,
  selectedAirportRef,
  setResults,
  status,
}: {
  contextRequestIdRef: RefObject<number>
  inputValueRef: RefObject<string>
  moduleRef: RefObject<AirportDataModule | null>
  open: boolean
  openRef: RefObject<boolean>
  resultsCacheRef: RefObject<Map<string, AirportOption[]>>
  selectedAirportRef: RefObject<AirportOption | null>
  setResults: Dispatch<SetStateAction<AirportOption[]>>
  status: Status
}) {
  const isEditingInput = useCallback(() => {
    const selected = selectedAirportRef.current
    if (inputValueRef.current === '') return false

    return inputValueRef.current !== (selected ? getAirportLabel(selected) : '')
  }, [inputValueRef, selectedAirportRef])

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

        const cityResults = airports.map(mapToAirportOption)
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
    [
      contextRequestIdRef,
      isEditingInput,
      moduleRef,
      openRef,
      resultsCacheRef,
      selectedAirportRef,
      setResults,
    ]
  )

  useEffect(() => {
    if (status !== 'ready' || !open) return

    const selected = selectedAirportRef.current
    if (!selected) return
    if (resultsCacheRef.current.has(selected.iata)) return

    void loadCityContext(selected)
  }, [loadCityContext, open, resultsCacheRef, selectedAirportRef, status])
}
