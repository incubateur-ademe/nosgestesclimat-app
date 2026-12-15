import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'

export const getAirportLabel = (airport: Airport) =>
  `${airport.airport.replace(/\s+Airport$/i, '')} (${airport.iata})`

const isSearchable = (query: string) => query.trim().length >= 2

export const getSearchQuery = (
  inputValue: string,
  selected: Airport | null
) => {
  if (!isSearchable(inputValue)) return ''
  if (selected && inputValue === getAirportLabel(selected)) return ''

  return inputValue
}

export const getDisplayedAirports = ({
  open,
  inputValue,
  selectedAirport,
  searchResults,
}: {
  open: boolean
  inputValue: string
  selectedAirport: Airport | null
  searchResults: Airport[]
}) => {
  if (getSearchQuery(inputValue, selectedAirport)) return searchResults
  if (!open || !selectedAirport) return []
  if (inputValue !== getAirportLabel(selectedAirport)) return []

  return [selectedAirport]
}
