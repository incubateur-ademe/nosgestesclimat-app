import type * as AirportData from 'airport-data-js/lite'
import { AirportDataLoadError } from '../errors/airport-data-load.error.ts'
import type { Airport } from '../types/airport.type.ts'

type AirportDataModule = typeof AirportData

let datasetPromise: Promise<AirportDataModule> | null = null

function loadAirportData(): Promise<AirportDataModule> {
  datasetPromise ??= import('airport-data-js/lite').catch((error) => {
    datasetPromise = null
    throw new AirportDataLoadError(error)
  })
  return datasetPromise
}

const mapToAirport = (airport: AirportData.Airport): Airport => ({
  iata: airport.iata,
  airport: airport.airport,
  city: airport.city,
  country_code: airport.country_code,
  city_code: airport.city_code,
  latitude: airport.latitude,
  longitude: airport.longitude,
})

export async function searchAirports(
  query: string,
  { limit = 10 }: { limit?: number } = {}
): Promise<Airport[]> {
  const airportData = await loadAirportData()
  const airports = await airportData.search(query, { limit })

  return airports.map(mapToAirport)
}
