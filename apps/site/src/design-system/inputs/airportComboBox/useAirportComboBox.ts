'use client'

import { useClientTranslation } from '@/hooks/useClientTranslation'
<<<<<<< HEAD
import { AirportDataLoadError } from '@nosgestesclimat/core/features/airports/errors/airport-data-load.error'
import { searchAirports } from '@nosgestesclimat/core/features/airports/services/search-airports.service'
import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'
import { useCallback, useEffect, useId, useState } from 'react'
=======

import {
  getAirportLabel,
  getSearchQuery,
  mapToAirportOption,
  type AirportOption,
} from './airportHelpers'

export type { AirportOption }

type AirportDataModule = typeof AirportData

type Status = 'loading' | 'ready' | 'error'
>>>>>>> b43cb2faa (fix(site): re-export AirportOption type from useAirportComboBox)

interface UseAirportComboBoxOptions {
  defaultValue?: Airport | null
  onChange?: (airport: Airport) => void
  placeholder?: string
  helperText?: string
  error?: string
}

export function useAirportComboBox({
  defaultValue = null,
  onChange,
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

  const [selectedAirport, setSelectedAirport] = useState<Airport | null>(
    defaultValue
  )
  const [inputValue, setInputValue] = useState(() =>
    defaultValue ? getAirportLabel(defaultValue) : ''
  )
  const [isOpen, setIsOpen] = useState(false)
  const [loadError, setLoadError] = useState(false)

  const searchQuery = getSearchQuery(inputValue, selectedAirport)
  const selectedLabel = selectedAirport
    ? getAirportLabel(selectedAirport)
    : null
  const {
    results: searchResults,
    isLoading: isSearching,
    error: searchError,
  } = useAirportSearch({ query: searchQuery })

  useEffect(() => {
    if (searchError instanceof AirportDataLoadError) {
      // The request hooks expose failures as state; closing the popup and
      // raising the alert is the error policy owned by this hook.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsOpen(false)
      setLoadError(true)
    }
  }, [searchError])

  const results = getDisplayedAirports({
    isOpen,
    inputValue,
    selectedAirport,
    searchResults,
  })

  const restoreSelectedLabel = useCallback(() => {
    setInputValue(selectedAirport ? getAirportLabel(selectedAirport) : '')
  }, [selectedAirport])

  const handleValueChange = useCallback(
    (airport: Airport | null) => {
      if (!airport) return

      setSelectedAirport(airport)
      setInputValue(getAirportLabel(airport))
      setLoadError(false)
      onChange?.(airport)
    },
    [onChange]
  )

  const handleInputValueChange = useCallback(
    (nextValue: string) => {
      setInputValue(nextValue)

      if (getSearchQuery(nextValue, selectedAirport)) {
        setLoadError(false)
      }
    },
    [selectedAirport]
  )

  const handleOpenChange = useCallback(
    (nextIsOpen: boolean) => {
      setIsOpen(nextIsOpen)

      if (!nextIsOpen) {
        // If no new option was selected
        restoreSelectedLabel()
        return
      }

      if (selectedLabel !== null && inputValue === selectedLabel) {
        setLoadError(false)
      }
    },
    [inputValue, restoreSelectedLabel, selectedLabel]
  )

  const canSearch = searchQuery !== ''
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
    isOpen,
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

interface AirportSearchState {
  query: string
  results: Airport[]
  error: unknown
  status: 'success' | 'error'
}

/** Searches the dataset for the current query and exposes the result list. */
function useAirportSearch({ query }: { query: string }) {
  const [state, setState] = useState<AirportSearchState>({
    query: '',
    results: [],
    error: null,
    status: 'success',
  })

  useEffect(() => {
    if (!query) {
      // Clearing the previous request state avoids replaying a stale result
      // or error when the same query is entered again later.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState((previous) =>
        previous.query === '' && previous.status === 'success'
          ? previous
          : { query: '', results: [], error: null, status: 'success' }
      )
      return
    }

    let cancelled = false

    searchAirports(query).then(
      (results) => {
        if (cancelled) return
        setState({ query, results, error: null, status: 'success' })
      },
      (error: unknown) => {
        if (cancelled) return
        setState({ query, results: [], error, status: 'error' })
      }
    )

    return () => {
      cancelled = true
    }
  }, [query])

  if (!query) {
    return { results: [], isLoading: false, error: null }
  }

  const isSettled = state.query === query

  return {
    results: state.results,
    isLoading: !isSettled,
    error: isSettled && state.status === 'error' ? state.error : null,
  }
}

export const getAirportLabel = (airport: Airport) =>
  `${airport.airport.replace(/\s+Airport$/i, '')} (${airport.iata})`

const isSearchable = (query: string) => query.trim().length >= 2

const getSearchQuery = (inputValue: string, selected: Airport | null) => {
  if (!isSearchable(inputValue)) return ''
  if (selected && inputValue === getAirportLabel(selected)) return ''

  return inputValue
}

const getDisplayedAirports = ({
  isOpen,
  inputValue,
  selectedAirport,
  searchResults,
}: {
  isOpen: boolean
  inputValue: string
  selectedAirport: Airport | null
  searchResults: Airport[]
}) => {
  if (getSearchQuery(inputValue, selectedAirport)) return searchResults
  if (!isOpen || !selectedAirport) return []
  if (inputValue !== getAirportLabel(selectedAirport)) return []

  return [selectedAirport]
}
