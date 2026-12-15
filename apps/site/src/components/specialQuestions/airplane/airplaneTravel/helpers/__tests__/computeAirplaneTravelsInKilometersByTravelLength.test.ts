import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'
import { describe, expect, it } from 'vitest'

import type { AirplaneTravelData } from '../../types'
import { computeAirplaneTravelsInKilometers } from '../computeAirplaneTravelsInKilometers'
import { computeAirplaneTravelsInKilometersByTravelLength } from '../computeAirplaneTravelsInKilometersByTravelLength'

const CDG: AirportOption = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
  latitude: 49.0032,
  longitude: 2.567,
}

const BCN: AirportOption = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
  city: 'Barcelona',
  country_code: 'ES',
  latitude: 41.303,
  longitude: 2.0759,
}

const EQUATOR_START: AirportOption = {
  iata: 'E00',
  airport: 'Equator 0',
  city: 'Equator',
  country_code: 'XX',
  latitude: 0,
  longitude: 0,
}

const EQUATOR_13: AirportOption = {
  iata: 'E13',
  airport: 'Equator 13',
  city: 'Equator',
  country_code: 'XX',
  latitude: 0,
  longitude: 13,
}

const EQUATOR_14: AirportOption = {
  iata: 'E14',
  airport: 'Equator 14',
  city: 'Equator',
  country_code: 'XX',
  latitude: 0,
  longitude: 14,
}

const createTravel = (
  overrides: Partial<AirplaneTravelData> = {}
): AirplaneTravelData => ({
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
    const travel = createTravel()

    expect(computeAirplaneTravelsInKilometersByTravelLength([travel])).toEqual({
      shortHaulKilometers: computeAirplaneTravelsInKilometers([travel]),
      mediumLongHaulKilometers: 0,
    })
  })

  it('classifies a travel of 1500 km or more as moyen et long courrier', () => {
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
