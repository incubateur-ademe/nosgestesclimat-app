'use client'

import { useClientTranslation } from '@/hooks/useClientTranslation'
import { AirportDataLoadError } from '@nosgestesclimat/core/features/airplane-travel/errors/airport-data-load.error'
import { AirportSearchError } from '@nosgestesclimat/core/features/airplane-travel/errors/airport-search.error'
import {
  searchAirports,
  type SearchAirportsError,
} from '@nosgestesclimat/core/features/airplane-travel/services/search-airports.service'
import type { Airport } from '@nosgestesclimat/core/features/airplane-travel/types/airport.type'
import { failure, success, type Result } from '@nosgestesclimat/core/lib/result'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useId, useState } from 'react'

interface UseAirportComboBoxOptions {
  defaultValue?: Airport | null
  onChange?: (airport: Airport | null) => void
  placeholder?: string
  helperText?: string
  error?: string
}

type AirportSearchState = 'IS_PENDING' | Result<Airport[], SearchAirportsError>

export function useAirportComboBox({
  defaultValue = null,
  onChange,
  placeholder,
  helperText,
  error,
}: UseAirportComboBoxOptions = {}) {
  const state = useAirportComboBoxState({ defaultValue, onChange })

  const searchResult = useAirportSearch({ query: state.searchQuery })
  const isBusy = searchResult === 'IS_PENDING'
  const airports =
    searchResult === 'IS_PENDING' || !searchResult.success
      ? []
      : searchResult.data
  const loadError =
    searchResult !== 'IS_PENDING' &&
    !searchResult.success &&
    searchResult.error instanceof AirportDataLoadError

  const a11y = useAirportComboBoxA11y({
    helperText,
    error,
    loadError,
  })

  const messages = useAirportComboBoxMessages({
    placeholder,
    isBusy,
    canSearch: state.canSearch,
    loadError,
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
    loadError,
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
      onChange?.(airport)
    },
    [onChange]
  )

  const handleInputValueChange = useCallback((nextValue: string) => {
    setInputValue(nextValue)
  }, [])

  const handleOpenChange = useCallback(
    (nextIsOpen: boolean) => {
      setIsOpen(nextIsOpen)

      if (!nextIsOpen) {
        // If no new option was selected
        restoreSelectedLabel()
      }
    },
    [restoreSelectedLabel]
  )

  return {
    selectedAirport,
    selectedLabel,
    inputValue,
    isOpen,
    searchQuery,
    canSearch,
    handleValueChange,
    handleInputValueChange,
    handleOpenChange,
    handleInputBlur: restoreSelectedLabel,
  }
}

function useAirportSearch({ query }: { query: string }): AirportSearchState {
  const search = useQuery({
    queryKey: ['airports', 'search', query],
    queryFn: () => searchAirports(query),
    enabled: query !== '',
    retry: false,
    staleTime: (query) => (query.state.data?.success === false ? 0 : Infinity),
  })

  if (query === '') return success([])
  if (search.isPending) return 'IS_PENDING'
  if (search.isError) return failure(new AirportSearchError(search.error))

  return search.data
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
