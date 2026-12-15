import type { Airport } from '@/services/airports/airport-search'

export type AirportOption = Airport

export const getAirportLabel = (airport: AirportOption) =>
  `${airport.airport.replace(/\s+Airport$/i, '')} (${airport.iata})`

export const isSearchable = (query: string) => query.trim().length >= 2

export const getSearchQuery = (
  inputValue: string,
  selected: AirportOption | null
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
  cityAirports,
}: {
  open: boolean
  inputValue: string
  selectedAirport: AirportOption | null
  searchResults: AirportOption[]
  cityAirports: AirportOption[]
}) => {
  if (getSearchQuery(inputValue, selectedAirport)) return searchResults
  if (!open || !selectedAirport) return []
  if (inputValue !== getAirportLabel(selectedAirport)) return []

  const withSelected = cityAirports.some(
    (airport) => airport.iata === selectedAirport.iata
  )
    ? cityAirports
    : [selectedAirport, ...cityAirports]

  return withSelected.filter(
    (airport, index, list) =>
      list.findIndex((candidate) => candidate.iata === airport.iata) === index
  )
}
