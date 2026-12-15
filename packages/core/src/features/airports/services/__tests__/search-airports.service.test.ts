import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as AirportDataLoadErrorModule from '../../errors/airport-data-load.error.ts'
import type * as AirportSearchService from '../search-airports.service.ts'

const airportDataMock = vi.hoisted(() => ({
  failImport: false,
  importCount: 0,
  search: vi.fn(),
}))

const CDG = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
}

describe('searchAirports', () => {
  let service: typeof AirportSearchService
  let AirportDataLoadError: typeof AirportDataLoadErrorModule.AirportDataLoadError

  beforeEach(async () => {
    vi.resetModules()
    airportDataMock.failImport = false
    airportDataMock.importCount = 0
    airportDataMock.search.mockReset()
    airportDataMock.search.mockResolvedValue([CDG])
    vi.doMock('airport-data-js/lite', () => {
      airportDataMock.importCount += 1
      if (airportDataMock.failImport) {
        throw new Error('Airport data import failed')
      }

      return {
        search: airportDataMock.search,
      }
    })

    service = await import('../search-airports.service.ts')
    ;({ AirportDataLoadError } =
      await import('../../errors/airport-data-load.error.ts'))
  })

  afterEach(() => {
    vi.doUnmock('airport-data-js/lite')
  })

  it('does not load the library before the first call', () => {
    expect(airportDataMock.importCount).toBe(0)
  })

  it('searches, maps the result and applies the default limit', async () => {
    airportDataMock.search.mockResolvedValue([
      {
        ...CDG,
        city: 'Paris',
        country_code: 'FR',
        city_code: 'PAR',
      },
    ])

    const result = await service.searchAirports('Paris')

    expect(airportDataMock.importCount).toBe(1)
    expect(airportDataMock.search).toHaveBeenCalledWith('Paris', { limit: 10 })
    expect(result).toEqual([CDG])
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

    expect(failure).toBeInstanceOf(AirportDataLoadError)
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
})
