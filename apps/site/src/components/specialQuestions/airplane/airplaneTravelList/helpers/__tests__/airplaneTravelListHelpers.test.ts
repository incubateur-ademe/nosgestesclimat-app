import { describe, expect, it } from 'vitest'

import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'

import type { AirplaneTravelData } from '../../../airplaneTravel/types'
import {
  areAirplaneTravelsValid,
  createAirplaneTravelListState,
  createEmptyAirplaneTravel,
  getAirplaneTravelModes,
  getInitialAirplaneTravelMode,
} from '../airplaneTravelListHelpers'

const CDG: AirportOption = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
}

const BCN: AirportOption = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
  city: 'Barcelona',
  country_code: 'ES',
}

const createTravel = (
  overrides: Partial<AirplaneTravelData> = {}
): AirplaneTravelData => ({
  id: 'travel-1',
  departure: null,
  destination: null,
  type: 'roundTrip',
  count: 1,
  ...overrides,
})

const COMPLETE_TRAVEL = createTravel({
  id: 'travel-complete',
  departure: CDG,
  destination: BCN,
})

describe('airplaneTravelListHelpers', () => {
  describe('createEmptyAirplaneTravel', () => {
    it('creates an empty round trip with a count of one', () => {
      expect(createEmptyAirplaneTravel('travel-new')).toEqual({
        id: 'travel-new',
        departure: null,
        destination: null,
        type: 'roundTrip',
        count: 1,
      })
    })
  })

  describe('getInitialAirplaneTravelMode', () => {
    it('returns minified for a complete travel', () => {
      expect(getInitialAirplaneTravelMode(COMPLETE_TRAVEL)).toBe('minified')
    })

    it('returns edit for an incomplete travel', () => {
      expect(getInitialAirplaneTravelMode(createTravel())).toBe('edit')
      expect(
        getInitialAirplaneTravelMode(createTravel({ departure: CDG }))
      ).toBe('edit')
    })
  })

  describe('getAirplaneTravelModes', () => {
    it('maps each travel id to its initial mode', () => {
      expect(getAirplaneTravelModes([COMPLETE_TRAVEL, createTravel()])).toEqual(
        {
          'travel-complete': 'minified',
          'travel-1': 'edit',
        }
      )
    })
  })

  describe('areAirplaneTravelsValid', () => {
    it('is true when every travel is complete', () => {
      expect(areAirplaneTravelsValid([COMPLETE_TRAVEL])).toBe(true)
    })

    it('is false when at least one travel is incomplete or the list is empty', () => {
      expect(areAirplaneTravelsValid([])).toBe(false)
      expect(areAirplaneTravelsValid([COMPLETE_TRAVEL, createTravel()])).toBe(
        false
      )
    })
  })

  describe('createAirplaneTravelListState', () => {
    it('normalizes an undefined or empty list to one empty edit travel', () => {
      const createId = () => 'travel-generated'

      expect(createAirplaneTravelListState(undefined, createId)).toEqual({
        travels: [createEmptyAirplaneTravel('travel-generated')],
        modes: { 'travel-generated': 'edit' },
      })
      expect(createAirplaneTravelListState([], createId)).toEqual({
        travels: [createEmptyAirplaneTravel('travel-generated')],
        modes: { 'travel-generated': 'edit' },
      })
    })

    it('keeps the provided travels and computes their modes', () => {
      expect(
        createAirplaneTravelListState(
          [COMPLETE_TRAVEL, createTravel()],
          () => 'unused'
        )
      ).toEqual({
        travels: [COMPLETE_TRAVEL, createTravel()],
        modes: {
          'travel-complete': 'minified',
          'travel-1': 'edit',
        },
      })
    })
  })
})
