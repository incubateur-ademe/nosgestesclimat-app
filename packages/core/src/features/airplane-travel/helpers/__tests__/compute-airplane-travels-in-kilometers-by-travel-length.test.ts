import { describe, expect, it } from 'vitest'
import { BCN, CDG, createEquatorAirport } from '../../fixtures.ts'
import type { AirplaneTravel } from '../../types/airplane-travel.type.ts'
import { computeAirplaneTravelsInKilometersByTravelLength } from '../compute-airplane-travels-in-kilometers-by-travel-length.ts'

const EQUATOR_START = createEquatorAirport('E00', 0)
const EQUATOR_13 = createEquatorAirport('E13', 13)
const EQUATOR_14 = createEquatorAirport('E14', 14)

const createTravel = (
  overrides: Partial<AirplaneTravel> = {}
): AirplaneTravel => ({
  id: 'travel-1',
  departure: CDG,
  destination: BCN,
  type: 'oneWay',
  count: 1,
  ...overrides,
})

describe('computeAirplaneTravelsInKilometersByTravelLength', () => {
  it('returns zeros when there is no travel and classifies around the 1500 km threshold', () => {
    expect(computeAirplaneTravelsInKilometersByTravelLength([])).toEqual({
      shortHaulKilometers: 0,
      mediumLongHaulKilometers: 0,
    })

    expect(
      computeAirplaneTravelsInKilometersByTravelLength([createTravel()])
    ).toEqual({
      shortHaulKilometers: 857.0835123121794,
      mediumLongHaulKilometers: 0,
    })

    expect(
      computeAirplaneTravelsInKilometersByTravelLength([
        createTravel({
          departure: EQUATOR_START,
          destination: EQUATOR_13,
        }),
      ])
    ).toEqual({
      shortHaulKilometers: 1445.5340463792636,
      mediumLongHaulKilometers: 0,
    })

    expect(
      computeAirplaneTravelsInKilometersByTravelLength([
        createTravel({
          departure: EQUATOR_START,
          destination: EQUATOR_14,
        }),
      ])
    ).toEqual({
      shortHaulKilometers: 0,
      mediumLongHaulKilometers: 1556.7289730238222 * 1.1,
    })
  })

  it('splits travels between the two categories and keeps round trip and count multipliers', () => {
    const shortTravel = createTravel({
      departure: CDG,
      destination: BCN,
      type: 'roundTrip',
      count: 2,
    })
    const longTravel = createTravel({
      id: 'travel-long',
      departure: EQUATOR_START,
      destination: EQUATOR_14,
      count: 3,
    })

    expect(
      computeAirplaneTravelsInKilometersByTravelLength([
        shortTravel,
        longTravel,
      ])
    ).toEqual({
      shortHaulKilometers: 857.0835123121794 * 2 * 2,
      mediumLongHaulKilometers: 1556.7289730238222 * 1.1 * 3,
    })
  })
})
