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
