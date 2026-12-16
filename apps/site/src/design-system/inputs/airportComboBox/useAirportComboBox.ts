'use client'

import { useClientTranslation } from '@/hooks/useClientTranslation'
import { AirportDataLoadError } from '@nosgestesclimat/core/features/airports/errors/airport-data-load.error'
import {
  searchAirports,
  type SearchAirportsError,
} from '@nosgestesclimat/core/features/airports/services/search-airports.service'
import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'
import { success, type Result } from '@nosgestesclimat/core/lib/result'
import { useCallback, useEffect, useId, useState } from 'react'

interface UseAirportComboBoxOptions {
  defaultValue?: Airport | null
  onChange?: (airport: Airport | null) => void
  placeholder?: string
  helperText?: string
  error?: string
}

interface AirportSearchQuery {
  query: string
  result: Result<Airport[], SearchAirportsError>
}

export function useAirportComboBox({
  defaultValue = null,
  onChange,
  placeholder,
  helperText,
  error,
}: UseAirportComboBoxOptions = {}) {
  const state = useAirportComboBoxState({ defaultValue, onChange })

  const { airports, isBusy } = useAirportSearch({
    query: state.searchQuery,
    onLoadError: state.reportLoadError,
  })

  const a11y = useAirportComboBoxA11y({
    helperText,
    error,
    loadError: state.loadError,
  })

  const messages = useAirportComboBoxMessages({
    placeholder,
    isBusy,
    canSearch: state.canSearch,
    loadError: state.loadError,
  })

  const results = getDisplayedAirports({
    searchQuery: state.searchQuery,
    searchResults: airports,
    isOpen: state.isOpen,
    selectedAirport: state.selectedAirport,
    selectedLabel: state.selectedLabel,
    inputValue: state.inputValue,
  })

  return {
    ...a11y,
    ...messages,
    loadError: state.loadError,
    isBusy,
    canSearch: state.canSearch,
    inputValue: state.inputValue,
    results,
    selectedAirport: state.selectedAirport,
    isOpen: state.isOpen,
    handleOpenChange: state.handleOpenChange,
    handleInputValueChange: state.handleInputValueChange,
    handleValueChange: state.handleValueChange,
    handleInputBlur: state.handleInputBlur,
  }
}

function useAirportComboBoxState({
  defaultValue = null,
  onChange,
}: Pick<UseAirportComboBoxOptions, 'defaultValue' | 'onChange'> = {}) {
  const [selectedAirport, setSelectedAirport] = useState<Airport | null>(
    defaultValue
  )
  const [inputValue, setInputValue] = useState(() =>
    defaultValue ? getAirportLabel(defaultValue) : ''
  )
  const [isOpen, setIsOpen] = useState(false)
  const [loadError, setLoadError] = useState(false)

  const selectedLabel = selectedAirport
    ? getAirportLabel(selectedAirport)
    : null
  const searchQuery = getSearchQuery(inputValue, selectedAirport)
  const canSearch = searchQuery !== ''

  const restoreSelectedLabel = useCallback(() => {
    setInputValue(selectedAirport ? getAirportLabel(selectedAirport) : '')
  }, [selectedAirport])

  const handleValueChange = useCallback(
    (airport: Airport | null) => {
      setSelectedAirport(airport)
      setInputValue(airport ? getAirportLabel(airport) : '')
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

  const reportLoadError = useCallback(() => {
    setIsOpen(false)
    setLoadError(true)
  }, [])

  return {
    selectedAirport,
    selectedLabel,
    inputValue,
    isOpen,
    loadError,
    searchQuery,
    canSearch,
    handleValueChange,
    handleInputValueChange,
    handleOpenChange,
    handleInputBlur: restoreSelectedLabel,
    reportLoadError,
  }
}

function useAirportSearch({
  query,
  onLoadError,
}: {
  query: string
  onLoadError: () => void
}) {
  const [fetchedQuery, setFetchedQuery] = useState<AirportSearchQuery>({
    query: '',
    result: success([]),
  })

  useEffect(() => {
    if (!query) return

    let cancelled = false

    void searchAirports(query).then((result) => {
      if (cancelled) return

      setFetchedQuery({ query, result })

      if (!result.success && result.error instanceof AirportDataLoadError) {
        onLoadError()
      }
    })

    return () => {
      cancelled = true
    }
  }, [query, onLoadError])

  const isSettled = fetchedQuery.query === query

  return {
    airports:
      query !== '' && fetchedQuery.result.success
        ? fetchedQuery.result.data
        : [],
    isBusy: query !== '' && !isSettled,
    error:
      isSettled && !fetchedQuery.result.success
        ? fetchedQuery.result.error
        : null,
  }
}

function useAirportComboBoxA11y({
  helperText,
  error,
  loadError,
}: Pick<UseAirportComboBoxOptions, 'helperText' | 'error'> & {
  loadError: boolean
}) {
  const id = useId()
  const inputId = `airport-combobox-${id}`
  const labelId = `airport-combobox-label-${id}`
  const helperTextId = `airport-combobox-helper-${id}`
  const errorId = `airport-combobox-error-${id}`
  const loadErrorId = `airport-combobox-load-error-${id}`

  const describedBy =
    [
      helperText ? helperTextId : null,
      error ? errorId : null,
      loadError ? loadErrorId : null,
    ]
      .filter(Boolean)
      .join(' ') || undefined

  return { inputId, labelId, helperTextId, errorId, loadErrorId, describedBy }
}

function useAirportComboBoxMessages({
  placeholder,
  isBusy,
  canSearch,
  loadError,
}: Pick<UseAirportComboBoxOptions, 'placeholder'> & {
  isBusy: boolean
  canSearch: boolean
  loadError: boolean
}) {
  const { t } = useClientTranslation()

  let emptyMessage: string | null = null
  if (!loadError) {
    if (isBusy) {
      emptyMessage = t('airportComboBox.searching', 'Recherche…')
    } else if (!canSearch) {
      emptyMessage = t(
        'airportComboBox.hint',
        'Saisir au moins 2 caractères pour rechercher un aéroport'
      )
    } else {
      emptyMessage = t('airportComboBox.noResults', 'Aucun aéroport trouvé')
    }
  }

  return {
    emptyMessage,
    placeholderText:
      placeholder ??
      t(
        'airportComboBox.placeholder',
        'Tapez une ville ou un code (ex. Paris, CDG)'
      ),
    loadErrorMessage: t(
      'airportComboBox.loadError',
      'Impossible de charger la liste des aéroports'
    ),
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
  searchQuery,
  searchResults,
  isOpen,
  selectedAirport,
  selectedLabel,
  inputValue,
}: {
  searchQuery: string
  searchResults: Airport[]
  isOpen: boolean
  selectedAirport: Airport | null
  selectedLabel: string | null
  inputValue: string
}) => {
  if (searchQuery) return searchResults
  if (!isOpen || !selectedAirport) return []
  if (inputValue !== selectedLabel) return []

  return [selectedAirport]
}
