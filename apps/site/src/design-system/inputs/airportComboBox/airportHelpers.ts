import type { Airport } from 'airport-data-js/lite'

export interface AirportOption {
  iata: string
  airport: string
  city: string
  country_code: string
  city_code?: string
}

export const getAirportLabel = (airport: AirportOption) =>
  `${airport.airport.replace(/\s+Airport$/i, '')} (${airport.iata})`

export const mapToAirportOption = (airport: Airport): AirportOption => ({
  iata: airport.iata,
  airport: airport.airport,
  city: airport.city,
  country_code: airport.country_code,
  city_code: airport.city_code,
})

export const isSearchable = (query: string) => query.trim().length >= 2

export const getSearchQuery = (
  inputValue: string,
  selected: AirportOption | null
) => {
  if (!isSearchable(inputValue)) return ''
  if (selected && inputValue === getAirportLabel(selected)) return ''

  return inputValue
}
