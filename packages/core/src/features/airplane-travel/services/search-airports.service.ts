import type * as AirportData from 'airport-data-js/lite'
import { failure, success, type Result } from '../../../lib/result.ts'
import { AirportDataLoadError } from '../errors/airport-data-load.error.ts'
import { AirportSearchError } from '../errors/airport-search.error.ts'
import type { Airport } from '../types/airport.type.ts'

type AirportDataModule = typeof AirportData

export type SearchAirportsError = AirportDataLoadError | AirportSearchError

let datasetPromise: Promise<
  Result<AirportDataModule, AirportDataLoadError>
> | null = null

function loadAirportData(): Promise<
  Result<AirportDataModule, AirportDataLoadError>
> {
  datasetPromise ??= import('airport-data-js/lite').then(
    (airportData) => success(airportData),
    (cause) => {
      datasetPromise = null
      return failure(new AirportDataLoadError(cause))
    }
  )
  return datasetPromise
}

const mapToAirport = (airport: AirportData.Airport): Airport => ({
  iata: airport.iata,
  airport: airport.airport,
  city: airport.city,
  countryCode: airport.country_code,
  cityCode: airport.city_code,
  latitude: airport.latitude,
  longitude: airport.longitude,
})

export async function searchAirports(
  query: string,
  { limit = 10 }: { limit?: number } = {}
): Promise<Result<Airport[], SearchAirportsError>> {
  const airportData = await loadAirportData()
  if (!airportData.success) {
    return airportData
  }

  try {
    const airports = await airportData.data.search(query, { limit })

    return success(airports.map(mapToAirport))
  } catch (cause) {
    return failure(new AirportSearchError(cause))
  }
}
