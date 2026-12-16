import { describe, expect, it } from 'vitest'
import type { CompleteAirplaneTravel } from '../../types/airplane-travel.type.ts'
import { computeAirplaneTravelsInKilometersByTravelLength } from '../compute-airplane-travels-in-kilometers-by-travel-length.ts'
import { computeAirplaneTravelsInKilometers } from '../compute-airplane-travels-in-kilometers.ts'
import {
  BCN,
  CDG,
  createAirplaneTravel,
  createEquatorAirport,
} from './fixtures.ts'

const EQUATOR_START = createEquatorAirport('E00', 0)
const EQUATOR_13 = createEquatorAirport('E13', 13)
const EQUATOR_14 = createEquatorAirport('E14', 14)

const createTravel = (
  overrides: Parameters<typeof createAirplaneTravel>[0] = {}
) =>
  createAirplaneTravel({
    id: 'travel-1',
    departure: CDG,
    destination: BCN,
    type: 'oneWay',
    count: 1,
    ...overrides,
  })

const createCompleteTravel = (
  overrides: Partial<CompleteAirplaneTravel> = {}
): CompleteAirplaneTravel => ({
  id: 'travel-1',
  departure: CDG,
  destination: BCN,
  type: 'oneWay',
  count: 1,
  ...overrides,
})

describe('computeAirplaneTravelsInKilometersByTravelLength', () => {
  it('returns zeros when there is no complete travel', () => {
    expect(computeAirplaneTravelsInKilometersByTravelLength([])).toEqual({
      shortHaulKilometers: 0,
      mediumLongHaulKilometers: 0,
    })
    expect(
      computeAirplaneTravelsInKilometersByTravelLength([
        createTravel({ departure: null }),
        createTravel({ destination: null }),
      ])
    ).toEqual({
      shortHaulKilometers: 0,
      mediumLongHaulKilometers: 0,
    })
  })

  it('classifies a travel under 1500 km as court courrier', () => {
    const travel = createCompleteTravel()

    expect(computeAirplaneTravelsInKilometersByTravelLength([travel])).toEqual({
      shortHaulKilometers: computeAirplaneTravelsInKilometers([travel]),
      mediumLongHaulKilometers: 0,
    })
  })

  it('classifies a travel of 1500 km or more as moyen et long courrier', () => {
    const shortNearThreshold = createCompleteTravel({
      departure: EQUATOR_START,
      destination: EQUATOR_13,
    })
    const longNearThreshold = createCompleteTravel({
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
    const shortTravel = createCompleteTravel({
      departure: CDG,
      destination: BCN,
      type: 'roundTrip',
      count: 2,
    })
    const longTravel = createCompleteTravel({
      id: 'travel-long',
      departure: EQUATOR_START,
      destination: EQUATOR_14,
      count: 3,
    })
    const incompleteTravel = createTravel({
      id: 'travel-incomplete',
      destination: null,
      count: 4,
    })

    expect(
      computeAirplaneTravelsInKilometersByTravelLength([
        shortTravel,
        longTravel,
        incompleteTravel,
      ])
    ).toEqual({
      shortHaulKilometers: computeAirplaneTravelsInKilometers([shortTravel]),
      mediumLongHaulKilometers: computeAirplaneTravelsInKilometers([
        longTravel,
      ]),
    })
  })
})
