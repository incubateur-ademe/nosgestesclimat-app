import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'
import { describe, expect, it } from 'vitest'

import { BCN, CDG, createAirplaneTravel as createTravel } from '../../fixtures'
import type { AirplaneTravels } from '../../types'
import { computeAirplaneTravelsInKilometers } from '../computeAirplaneTravelsInKilometers'

const createEquatorAirport = (
  iata: string,
  longitude: number
): Airport => ({
  iata,
  airport: `Equator ${longitude}`,
  city: 'Equator',
  country_code: 'XX',
  latitude: 0,
  longitude,
})

const EQUATOR_START = createEquatorAirport('E00', 0)
const EQUATOR_13 = createEquatorAirport('E13', 13)
const EQUATOR_14 = createEquatorAirport('E14', 14)

const CDG_BCN_KM = 857.0835123121794

const createDefaultTravel = (
  overrides: Parameters<typeof createTravel>[0] = {}
) =>
  createTravel({
    departure: CDG,
    destination: BCN,
    type: 'oneWay',
    count: 1,
    ...overrides,
  })

describe('computeAirplaneTravelsInKilometers', () => {
  it('returns 0 when no travel is complete', () => {
    expect(computeAirplaneTravelsInKilometers([])).toBe(0)
    expect(
      computeAirplaneTravelsInKilometers([
        createDefaultTravel({ departure: null }),
        createDefaultTravel({ destination: null }),
      ])
    ).toBe(0)
  })

  it('computes the orthodromic distance of a one-way travel', () => {
    expect(
      computeAirplaneTravelsInKilometers([createDefaultTravel()])
    ).toBeCloseTo(CDG_BCN_KM, 10)
  })

  it('doubles the distance for a round trip', () => {
    expect(
      computeAirplaneTravelsInKilometers([
        createDefaultTravel({ type: 'roundTrip' }),
      ])
    ).toBeCloseTo(CDG_BCN_KM * 2, 10)
  })

  it('multiplies the distance by the travel count', () => {
    expect(
      computeAirplaneTravelsInKilometers([createDefaultTravel({ count: 3 })])
    ).toBeCloseTo(CDG_BCN_KM * 3, 10)
  })

  it('ignores incomplete travels and sums complete ones', () => {
    const travels: AirplaneTravels = [
      createDefaultTravel(),
      createDefaultTravel({ departure: null, count: 4 }),
      createDefaultTravel({ type: 'roundTrip', count: 2 }),
    ]

    expect(computeAirplaneTravelsInKilometers(travels)).toBeCloseTo(
      CDG_BCN_KM * (1 + 2 * 2),
      10
    )
  })

  it('applies a 10% stopover factor to one-way distances above 1500 km', () => {
    expect(
      computeAirplaneTravelsInKilometers([
        createDefaultTravel({
          departure: EQUATOR_START,
          destination: EQUATOR_14,
        }),
      ])
    ).toBeCloseTo(1556.7289730238222 * 1.1, 10)
  })

  it('does not apply the stopover factor at or below 1500 km', () => {
    expect(
      computeAirplaneTravelsInKilometers([
        createDefaultTravel({
          departure: EQUATOR_START,
          destination: EQUATOR_13,
        }),
      ])
    ).toBeCloseTo(1445.5340463792636, 10)
  })

  it('applies the stopover factor before the round trip and count multipliers', () => {
    expect(
      computeAirplaneTravelsInKilometers([
        createDefaultTravel({
          departure: EQUATOR_START,
          destination: EQUATOR_13,
          type: 'roundTrip',
          count: 2,
        }),
      ])
    ).toBeCloseTo(1445.5340463792636 * 2 * 2, 10)
  })
})
