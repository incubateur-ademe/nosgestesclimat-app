'use client'

import { useCallback, useEffect, useId, useState } from 'react'

import { useClientTranslation } from '@/hooks/useClientTranslation'
import {
  AirportDataLoadError,
  getCityAirports,
  searchAirports,
} from '@/services/airports/airport-search'

import {
  getAirportLabel,
  getDisplayedAirports,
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

  const searchQuery = getSearchQuery(inputValue, selectedAirport)
  const selectedLabel = selectedAirport
    ? getAirportLabel(selectedAirport)
    : null
  const isCityMode =
    open &&
    selectedAirport !== null &&
    selectedLabel !== null &&
    inputValue === selectedLabel

  const {
    results: searchResults,
    isLoading: isSearching,
    error: searchError,
  } = useAirportSearch({ query: searchQuery, limit })

  const { airports: cityAirports, error: cityError } = useCityAirports({
    selectedAirport,
    enabled: isCityMode,
  })

  useEffect(() => {
    if (
      searchError instanceof AirportDataLoadError ||
      cityError instanceof AirportDataLoadError
    ) {
      // The request hooks expose failures as state; closing the popup and
      // raising the alert is the error policy owned by this hook.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false)
      setLoadError(true)
    }
  }, [searchError, cityError])

  const results = getDisplayedAirports({
    open,
    inputValue,
    selectedAirport,
    searchResults,
    cityAirports,
  })

  const restoreSelectedLabel = useCallback(() => {
    setInputValue(selectedAirport ? getAirportLabel(selectedAirport) : '')
  }, [selectedAirport])

  const handleValueChange = useCallback(
    (airport: AirportOption | null) => {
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
    (nextOpen: boolean) => {
      setOpen(nextOpen)

      if (!nextOpen) {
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

interface AirportSearchState {
  query: string
  results: AirportOption[]
  error: unknown
  status: 'success' | 'error'
}

/** Searches the dataset for the current query and exposes the result list. */
function useAirportSearch({ query, limit }: { query: string; limit: number }) {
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

    searchAirports(query, { limit }).then(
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
  }, [query, limit])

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

interface CityAirportsState {
  key: string | null
  airports: AirportOption[]
  error: unknown
  status: 'success' | 'error'
}

/** Loads the selected airport's city airports when enabled. */
function useCityAirports({
  selectedAirport,
  enabled,
}: {
  selectedAirport: AirportOption | null
  enabled: boolean
}) {
  const [state, setState] = useState<CityAirportsState>({
    key: null,
    airports: [],
    error: null,
    status: 'success',
  })

  const city = selectedAirport?.city
  const cityCode = selectedAirport?.city_code
  const cityKey =
    enabled && city !== undefined ? `${city}|${cityCode ?? ''}` : null

  useEffect(() => {
    if (!enabled || city === undefined) {
      // Clearing the previous request state ensures a new activation starts
      // from a clean loading state instead of replaying a stale error.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState((previous) =>
        previous.key === null
          ? previous
          : { key: null, airports: [], error: null, status: 'success' }
      )
      return
    }

    const cityName = city
    const key = `${cityName}|${cityCode ?? ''}`
    let cancelled = false

    getCityAirports({ city: cityName, cityCode }).then(
      (airports) => {
        if (cancelled) return
        setState({ key, airports, error: null, status: 'success' })
      },
      (error: unknown) => {
        if (cancelled) return
        setState({ key, airports: [], error, status: 'error' })
      }
    )

    return () => {
      cancelled = true
    }
  }, [city, cityCode, enabled])

  if (!enabled || cityKey === null) {
    return { airports: [], isLoading: false, error: null }
  }

  const isSettled = state.key === cityKey

  return {
    airports: isSettled ? state.airports : [],
    isLoading: !isSettled,
    error: isSettled && state.status === 'error' ? state.error : null,
  }
}
