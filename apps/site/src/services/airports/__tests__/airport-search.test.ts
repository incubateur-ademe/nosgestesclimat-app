import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as AirportSearchService from '../airport-search'

const airportDataMock = vi.hoisted(() => ({
  failImport: false,
  importCount: 0,
  search: vi.fn(),
  getAirportsByCity: vi.fn(),
  getAirportsByCityCode: vi.fn(),
}))

const CDG = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
}

const ORY = {
  iata: 'ORY',
  airport: 'Paris Orly Airport',
  city: 'Paris',
  country_code: 'FR',
}

describe('airport-search', () => {
  let service: typeof AirportSearchService

  beforeEach(async () => {
    vi.resetModules()
    airportDataMock.failImport = false
    airportDataMock.importCount = 0
    airportDataMock.search.mockReset()
    airportDataMock.search.mockResolvedValue([CDG])
    airportDataMock.getAirportsByCity.mockReset()
    airportDataMock.getAirportsByCity.mockResolvedValue([])
    airportDataMock.getAirportsByCityCode.mockReset()
    airportDataMock.getAirportsByCityCode.mockResolvedValue([])
    vi.doMock('airport-data-js/lite', () => {
      airportDataMock.importCount += 1
      if (airportDataMock.failImport) {
        throw new Error('Airport data import failed')
      }

      return {
        search: airportDataMock.search,
        getAirportsByCity: airportDataMock.getAirportsByCity,
        getAirportsByCityCode: airportDataMock.getAirportsByCityCode,
      }
    })

    service = await import('../airport-search')
  })

  afterEach(() => {
    vi.doUnmock('airport-data-js/lite')
  })

  it('does not load the library before the first call', () => {
    expect(airportDataMock.importCount).toBe(0)
  })

  it('searches, maps the result and applies the default limit', async () => {
    airportDataMock.search.mockResolvedValue([{ ...CDG, city_code: 'PAR' }])

    const result = await service.searchAirports('Paris')

    expect(airportDataMock.importCount).toBe(1)
    expect(airportDataMock.search).toHaveBeenCalledWith('Paris', { limit: 10 })
    expect(result).toEqual([{ ...CDG, city_code: 'PAR' }])
  })

  it('passes the query unchanged and overrides the limit', async () => {
    await service.searchAirports('  Paris ', { limit: 5 })

    expect(airportDataMock.search).toHaveBeenCalledWith('  Paris ', {
      limit: 5,
    })
  })

  it('shares a single import between concurrent calls', async () => {
    const [first, second] = await Promise.all([
      service.searchAirports('pa'),
      service.searchAirports('par'),
    ])

    expect(airportDataMock.importCount).toBe(1)
    expect(first).toEqual([CDG])
    expect(second).toEqual([CDG])
    expect(airportDataMock.search).toHaveBeenCalledTimes(2)
  })

  it('reuses the loaded module across calls', async () => {
    await service.searchAirports('pa')
    await service.searchAirports('par')

    expect(airportDataMock.importCount).toBe(1)
  })

  it('resets the cache after an import failure and retries on the next call', async () => {
    airportDataMock.failImport = true
    const failure: unknown = await service
      .searchAirports('Paris')
      .catch((error: unknown): unknown => error)

    expect(failure).toBeInstanceOf(service.AirportDataLoadError)
    const cause = failure instanceof Error ? failure.cause : null
    expect(cause).toBeInstanceOf(Error)
    expect(airportDataMock.importCount).toBe(1)

    airportDataMock.failImport = false
    await expect(service.searchAirports('Paris')).resolves.toEqual([CDG])
    expect(airportDataMock.importCount).toBe(2)
  })

  it('does not invalidate the module cache when a search rejects', async () => {
    const searchFailure = new Error('Search failed')
    airportDataMock.search.mockRejectedValueOnce(searchFailure)

    await expect(service.searchAirports('pa')).rejects.toBe(searchFailure)

    airportDataMock.search.mockResolvedValueOnce([CDG])
    await expect(service.searchAirports('pa')).resolves.toEqual([CDG])
    expect(airportDataMock.importCount).toBe(1)
  })

  it('loads city airports from the city name', async () => {
    airportDataMock.getAirportsByCity.mockResolvedValue([ORY])

    const result = await service.getCityAirports({ city: 'Paris' })

    expect(airportDataMock.getAirportsByCity).toHaveBeenCalledWith('Paris')
    expect(airportDataMock.getAirportsByCityCode).not.toHaveBeenCalled()
    expect(result).toEqual([ORY])
  })

  it('falls back to the city code when the city lookup is empty', async () => {
    airportDataMock.getAirportsByCity.mockResolvedValue([])
    airportDataMock.getAirportsByCityCode.mockResolvedValue([ORY])

    const result = await service.getCityAirports({
      city: 'Paris',
      cityCode: 'PAR',
    })

    expect(airportDataMock.getAirportsByCity).toHaveBeenCalledWith('Paris')
    expect(airportDataMock.getAirportsByCityCode).toHaveBeenCalledWith('PAR')
    expect(result).toEqual([ORY])
  })

  it('uses the city code directly when the city is empty', async () => {
    airportDataMock.getAirportsByCityCode.mockResolvedValue([ORY])

    const result = await service.getCityAirports({
      city: '',
      cityCode: 'PAR',
    })

    expect(airportDataMock.getAirportsByCity).not.toHaveBeenCalled()
    expect(airportDataMock.getAirportsByCityCode).toHaveBeenCalledWith('PAR')
    expect(result).toEqual([ORY])
  })

  it('returns an empty list when neither city nor city code is provided', async () => {
    const result = await service.getCityAirports({ city: '' })

    expect(airportDataMock.getAirportsByCity).not.toHaveBeenCalled()
    expect(airportDataMock.getAirportsByCityCode).not.toHaveBeenCalled()
    expect(result).toEqual([])
  })

  it('propagates a city lookup error without falling back to the city code', async () => {
    const cityFailure = new Error('City lookup failed')
    airportDataMock.getAirportsByCity.mockRejectedValue(cityFailure)

    await expect(
      service.getCityAirports({ city: 'Paris', cityCode: 'PAR' })
    ).rejects.toBe(cityFailure)
    expect(airportDataMock.getAirportsByCityCode).not.toHaveBeenCalled()
  })

  it('wraps an import failure during a city lookup', async () => {
    airportDataMock.failImport = true

    await expect(
      service.getCityAirports({ city: 'Paris' })
    ).rejects.toBeInstanceOf(service.AirportDataLoadError)
  })
})
