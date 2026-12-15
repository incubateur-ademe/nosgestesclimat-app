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

  const handleLoadError = useCallback(() => {
    setOpen(false)
  }, [])

  const { status, moduleRef } = useAirportDataModule(handleLoadError)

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
    inputValue,
    moduleRef,
    open,
    selectedAirport,
    setResults,
    status,
  })

  const restoreSelectedLabel = useCallback(() => {
    setInputValue(selectedAirport ? getAirportLabel(selectedAirport) : '')
  }, [selectedAirport])

  const handleValueChange = useCallback(
    (airport: AirportOption | null) => {
      if (!airport) return

      setResults(
        results.some((result) => result.iata === airport.iata)
          ? results
          : [airport]
      )
      setSelectedAirport(airport)
      setInputValue(getAirportLabel(airport))
      setIsSearching(false)
      onChange?.(airport)
    },
    [onChange, results, setResults, setIsSearching]
  )

  const handleInputValueChange = useCallback(
    (nextValue: string) => {
      setInputValue(nextValue)

      const searchQuery = getSearchQuery(nextValue, selectedAirport)

      if (!searchQuery) {
        setResults([])
        setIsSearching(false)
        return
      }

      setIsSearching(true)
    },
    [selectedAirport, setResults, setIsSearching]
  )

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen)

      if (!nextOpen) {
        restoreSelectedLabel()
        setIsSearching(false)
        return
      }

      setResults(selectedAirport ? [selectedAirport] : [])
    },
    [restoreSelectedLabel, selectedAirport, setResults, setIsSearching]
  )

  const canSearch = getSearchQuery(inputValue, selectedAirport) !== ''
  const isBusy = status === 'loading' || (isSearching && canSearch)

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
    inputId,
    labelId,
    helperTextId,
    errorId,
    loadErrorId,
    describedBy,
    emptyMessage,
    placeholderText,
    loadErrorMessage,
  }
}

/** Loads the airport dataset lazily and reports its availability. */
function useAirportDataModule(onError: () => void) {
  const [status, setStatus] = useState<Status>('loading')
  const moduleRef = useRef<AirportDataModule | null>(null)

  useEffect(() => {
    let cancelled = false

    import('airport-data-js/lite')
      .then((airportData) => {
        if (cancelled) return
        moduleRef.current = airportData
        setStatus('ready')
      })
      .catch(() => {
        if (cancelled) return
        moduleRef.current = null
        setStatus('error')
        onError()
      })

    return () => {
      cancelled = true
    }
  }, [onError])

  return { status, moduleRef }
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

/** Loads the selected airport's city airports while the list shows its label. */
function useAirportCityFallback({
  inputValue,
  moduleRef,
  open,
  selectedAirport,
  setResults,
  status,
}: {
  inputValue: string
  moduleRef: RefObject<AirportDataModule | null>
  open: boolean
  selectedAirport: AirportOption | null
  setResults: Dispatch<SetStateAction<AirportOption[]>>
  status: Status
}) {
  useEffect(() => {
    if (status !== 'ready' || !open || !selectedAirport) return
    if (inputValue !== getAirportLabel(selectedAirport)) return

    const airportData = moduleRef.current
    if (!airportData) return

    const selected = selectedAirport
    let cancelled = false
    const isCancelled = () => cancelled

    const loadCityContext = async () => {
      try {
        let airports = selected.city
          ? await airportData.getAirportsByCity(selected.city)
          : []

        if (isCancelled()) return

        if (airports.length === 0 && selected.city_code) {
          airports = await airportData.getAirportsByCityCode(selected.city_code)
        }

        if (isCancelled()) return

        const cityResults = airports.map(mapToAirportOption)
        const withSelected = cityResults.some(
          (result) => result.iata === selected.iata
        )
          ? cityResults
          : [selected, ...cityResults]
        const uniqueResults = withSelected.filter(
          (result, index, list) =>
            list.findIndex((candidate) => candidate.iata === result.iata) ===
            index
        )

        setResults(uniqueResults)
      } catch {
        if (!isCancelled()) {
          setResults([selected])
        }
      }
    }

    void loadCityContext()

    return () => {
      cancelled = true
    }
  }, [inputValue, moduleRef, open, selectedAirport, setResults, status])
}
