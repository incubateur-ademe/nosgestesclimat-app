import { describe, expect, it } from 'vitest'
import { BCN, CDG, createEquatorAirport } from '../../fixtures.ts'
import type { AirplaneTravel } from '../../types/airplane-travel.type.ts'
import { computeAirplaneTravelsInKilometersByTravelLength } from '../compute-airplane-travels-in-kilometers-by-travel-length.ts'
import { computeAirplaneTravelsInKilometers } from '../compute-airplane-travels-in-kilometers.ts'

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
  it('returns zeros when there is no travel', () => {
    expect(computeAirplaneTravelsInKilometersByTravelLength([])).toEqual({
      shortHaulKilometers: 0,
      mediumLongHaulKilometers: 0,
    })
  })

  it('classifies a travel under 1500 km as short-haul', () => {
    const travel = createTravel()

    expect(computeAirplaneTravelsInKilometersByTravelLength([travel])).toEqual({
      shortHaulKilometers: computeAirplaneTravelsInKilometers([travel]),
      mediumLongHaulKilometers: 0,
    })
  })

  it('classifies a travel of 1500 km or more as medium/long-haul', () => {
    const shortNearThreshold = createTravel({
      departure: EQUATOR_START,
      destination: EQUATOR_13,
    })
    const longNearThreshold = createTravel({
      id: 'travel-long',
      departure: EQUATOR_START,
      destination: EQUATOR_14,
    })

    expect(
      computeAirplaneTravelsInKilometersByTravelLength([shortNearThreshold])
        .shortHaulKilometers
    ).toBeCloseTo(computeAirplaneTravelsInKilometers([shortNearThreshold]), 10)
    expect(
      computeAirplaneTravelsInKilometersByTravelLength([longNearThreshold])
        .mediumLongHaulKilometers
    ).toBeCloseTo(computeAirplaneTravelsInKilometers([longNearThreshold]), 10)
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
      shortHaulKilometers: computeAirplaneTravelsInKilometers([shortTravel]),
      mediumLongHaulKilometers: computeAirplaneTravelsInKilometers([
        longTravel,
      ]),
    })
  })
})
