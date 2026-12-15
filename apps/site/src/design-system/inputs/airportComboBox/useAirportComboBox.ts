'use client'

import type { Dispatch, SetStateAction } from 'react'
import { useCallback, useEffect, useId, useState } from 'react'

import { useClientTranslation } from '@/hooks/useClientTranslation'
import {
  AirportDataLoadError,
  getCityAirports,
  searchAirports,
} from '@/services/airports/airport-search'

import {
  getAirportLabel,
  getSearchQuery,
  type AirportOption,
} from './airportHelpers'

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
  const [loadError, setLoadError] = useState(false)

  const handleLoadStart = useCallback(() => {
    setLoadError(false)
  }, [])

  const handleLoadError = useCallback(() => {
    setOpen(false)
    setLoadError(true)
  }, [])

  const { results, setResults, isSearching, setIsSearching } = useAirportSearch(
    {
      inputValue,
      limit,
      onLoadError: handleLoadError,
      onLoadStart: handleLoadStart,
      selectedAirport,
    }
  )

  useAirportCityFallback({
    inputValue,
    onLoadError: handleLoadError,
    onLoadStart: handleLoadStart,
    open,
    selectedAirport,
    setResults,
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
  const isBusy = isSearching && canSearch

  const describedBy =
    [
      helperText ? helperTextId : null,
      error ? errorId : null,
      loadError ? loadErrorId : null,
    ]
      .filter(Boolean)
      .join(' ') || undefined

  const emptyMessage = (() => {
    if (loadError) return null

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
    loadError,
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

/** Searches the dataset for the current input and exposes the result list. */
function useAirportSearch({
  inputValue,
  limit,
  onLoadError,
  onLoadStart,
  selectedAirport,
}: {
  inputValue: string
  limit: number
  onLoadError: () => void
  onLoadStart: () => void
  selectedAirport: AirportOption | null
}) {
  const [results, setResults] = useState<AirportOption[]>([])
  const [isSearching, setIsSearching] = useState(false)

  useEffect(() => {
    const searchQuery = getSearchQuery(inputValue, selectedAirport)
    if (!searchQuery) return

    let cancelled = false

    const runSearch = async () => {
      onLoadStart()

      try {
        const airports = await searchAirports(searchQuery, { limit })
        if (cancelled) return
        setResults(airports)
        setIsSearching(false)
      } catch (error) {
        if (cancelled) return
        setResults([])
        setIsSearching(false)
        if (error instanceof AirportDataLoadError) {
          onLoadError()
        }
      }
    }

    void runSearch()

    return () => {
      cancelled = true
    }
  }, [inputValue, limit, onLoadError, onLoadStart, selectedAirport])

  return { results, setResults, isSearching, setIsSearching }
}

/** Loads the selected airport's city airports while the list shows its label. */
function useAirportCityFallback({
  inputValue,
  onLoadError,
  onLoadStart,
  open,
  selectedAirport,
  setResults,
}: {
  inputValue: string
  onLoadError: () => void
  onLoadStart: () => void
  open: boolean
  selectedAirport: AirportOption | null
  setResults: Dispatch<SetStateAction<AirportOption[]>>
}) {
  useEffect(() => {
    if (!open || !selectedAirport) return
    if (inputValue !== getAirportLabel(selectedAirport)) return

    const selected = selectedAirport
    let cancelled = false
    const isCancelled = () => cancelled

    const loadCityContext = async () => {
      onLoadStart()

      try {
        const airports = await getCityAirports({
          city: selected.city,
          cityCode: selected.city_code,
        })

        if (isCancelled()) return

        const withSelected = airports.some(
          (result) => result.iata === selected.iata
        )
          ? airports
          : [selected, ...airports]
        const uniqueResults = withSelected.filter(
          (result, index, list) =>
            list.findIndex((candidate) => candidate.iata === result.iata) ===
            index
        )

        setResults(uniqueResults)
      } catch (error) {
        if (isCancelled()) return
        if (error instanceof AirportDataLoadError) {
          onLoadError()
          return
        }
        setResults([selected])
      }
    }

    void loadCityContext()

    return () => {
      cancelled = true
    }
  }, [inputValue, onLoadError, onLoadStart, open, selectedAirport, setResults])
}
