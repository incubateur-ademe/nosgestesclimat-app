import { describe, expect, it } from 'vitest'

import { BCN, CDG, createAirplaneTravel as createTravel } from '../../fixtures'
import type { CompleteAirplaneTravel } from '../../types'
import {
  MIN_AIRPLANE_TRAVEL_COUNT,
  getAirplaneTravelRoute,
  getAirplaneTravelViewMode,
  getAirportDisplayName,
  isAirplaneTravelComplete,
  normalizeAirplaneTravelCount,
} from '../airplaneTravelHelpers'

describe('airplaneTravelHelpers', () => {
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
    it('falls back to the minimum for non-finite values', () => {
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
})
