import { describe, expect, it } from 'vitest'

import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'

import type { AirplaneTravelData, CompleteAirplaneTravel } from '../../types'
import {
  DEFAULT_AIRPLANE_TRAVEL_COUNT,
  DEFAULT_AIRPLANE_TRAVEL_TYPE,
  MIN_AIRPLANE_TRAVEL_COUNT,
  getAirplaneTravelRoute,
  getAirplaneTravelViewMode,
  getAirportDisplayName,
  getTripTypeLabelKey,
  isAirplaneTravelComplete,
  normalizeAirplaneTravelCount,
} from '../airplaneTravelHelpers'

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

describe('airplaneTravelHelpers', () => {
  describe('defaults', () => {
    it('uses a round trip and a count of one by default', () => {
      expect(DEFAULT_AIRPLANE_TRAVEL_TYPE).toBe('roundTrip')
      expect(DEFAULT_AIRPLANE_TRAVEL_COUNT).toBe(1)
      expect(MIN_AIRPLANE_TRAVEL_COUNT).toBe(1)
    })
  })

  describe('getAirportDisplayName', () => {
    it('removes the Airport suffix case-insensitively', () => {
      expect(getAirportDisplayName(CDG)).toBe('Paris Charles de Gaulle')
      expect(
        getAirportDisplayName({ ...CDG, airport: 'Paris Orly airport' })
      ).toBe('Paris Orly')
    })

    it('keeps names that do not have the suffix', () => {
      expect(getAirportDisplayName({ ...CDG, airport: 'Paris Orly' })).toBe(
        'Paris Orly'
      )
    })
  })

  describe('isAirplaneTravelComplete', () => {
    it('is false when an airport is missing', () => {
      expect(isAirplaneTravelComplete(createTravel())).toBe(false)
      expect(isAirplaneTravelComplete(createTravel({ departure: CDG }))).toBe(
        false
      )
      expect(isAirplaneTravelComplete(createTravel({ destination: BCN }))).toBe(
        false
      )
    })

    it('is true when both airports are selected', () => {
      expect(
        isAirplaneTravelComplete(
          createTravel({ departure: CDG, destination: BCN })
        )
      ).toBe(true)
    })
  })

  describe('getAirplaneTravelViewMode', () => {
    it('keeps edit mode when the travel is incomplete', () => {
      expect(getAirplaneTravelViewMode('edit', createTravel())).toBe('edit')
      expect(getAirplaneTravelViewMode('minified', createTravel())).toBe('edit')
    })

    it('returns the requested mode when the travel is complete', () => {
      const travel = createTravel({ departure: CDG, destination: BCN })

      expect(getAirplaneTravelViewMode('edit', travel)).toBe('edit')
      expect(getAirplaneTravelViewMode('minified', travel)).toBe('minified')
    })
  })

  describe('getAirplaneTravelRoute', () => {
    it('returns display names for both airports', () => {
      const travel: CompleteAirplaneTravel = {
        ...createTravel(),
        departure: CDG,
        destination: BCN,
      }

      expect(getAirplaneTravelRoute(travel)).toEqual({
        from: 'Paris Charles de Gaulle',
        to: 'Barcelona El Prat',
      })
    })
  })

  describe('normalizeAirplaneTravelCount', () => {
    it('falls back to the minimum for empty or non-finite values', () => {
      expect(normalizeAirplaneTravelCount('')).toBe(MIN_AIRPLANE_TRAVEL_COUNT)
      expect(normalizeAirplaneTravelCount(Number.NaN)).toBe(
        MIN_AIRPLANE_TRAVEL_COUNT
      )
      expect(normalizeAirplaneTravelCount(Number.POSITIVE_INFINITY)).toBe(
        MIN_AIRPLANE_TRAVEL_COUNT
      )
    })

    it('clamps values below the minimum', () => {
      expect(normalizeAirplaneTravelCount(0)).toBe(MIN_AIRPLANE_TRAVEL_COUNT)
      expect(normalizeAirplaneTravelCount(-4)).toBe(MIN_AIRPLANE_TRAVEL_COUNT)
    })

    it('keeps valid integers and truncates decimals', () => {
      expect(normalizeAirplaneTravelCount(1)).toBe(1)
      expect(normalizeAirplaneTravelCount(12)).toBe(12)
      expect(normalizeAirplaneTravelCount(2.9)).toBe(2)
    })
  })

  describe('getTripTypeLabelKey', () => {
    it('returns the summary key for each trip type', () => {
      expect(getTripTypeLabelKey('roundTrip')).toBe(
        'airplaneTravel.type.roundTripSummary'
      )
      expect(getTripTypeLabelKey('oneWay')).toBe(
        'airplaneTravel.type.oneWaySummary'
      )
    })
  })
})
