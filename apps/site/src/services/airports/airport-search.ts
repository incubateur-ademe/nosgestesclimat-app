import type * as AirportData from 'airport-data-js/lite'

export interface Airport {
  iata: string
  airport: string
  city: string
  country_code: string
  city_code?: string
}

type AirportDataModule = typeof AirportData

let datasetPromise: Promise<AirportDataModule> | null = null

export class AirportDataLoadError extends Error {
  constructor(cause?: unknown) {
    super('Unable to load airport data', { cause })
    this.name = 'AirportDataLoadError'
  }
}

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
})

export async function searchAirports(
  query: string,
  { limit = 10 }: { limit?: number } = {}
): Promise<Airport[]> {
  const airportData = await loadAirportData()
  const airports = await airportData.search(query, { limit })

  return airports.map(mapToAirport)
}

export async function getCityAirports({
  city,
  cityCode,
}: {
  city: string
  cityCode?: string
}): Promise<Airport[]> {
  const airportData = await loadAirportData()
  let airports: AirportData.Airport[] = city
    ? await airportData.getAirportsByCity(city)
    : []

  if (airports.length === 0 && cityCode) {
    airports = await airportData.getAirportsByCityCode(cityCode)
  }

  return airports.map(mapToAirport)
}
