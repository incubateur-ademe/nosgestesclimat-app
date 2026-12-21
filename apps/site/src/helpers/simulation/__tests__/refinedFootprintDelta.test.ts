import { beforeEach, describe, expect, it } from 'vitest'
import {
  computeFootprintUpdateDelta,
  consumeRefinedPreviousBilan,
  saveRefinedPreviousBilan,
} from '../refinedFootprintDelta'

describe('computeFootprintUpdateDelta', () => {
  it('computes a decrease from values rounded to 0.1 t', () => {
    expect(computeFootprintUpdateDelta(11_540, 10_120)).toEqual({
      direction: 'decrease',
      previousRoundedKg: 11_500,
      currentRoundedKg: 10_100,
      absDeltaRoundedKg: 1_400,
    })
  })

  it('computes an increase from rounded values without floating-point drift', () => {
    expect(computeFootprintUpdateDelta(10_340, 11_210)).toEqual({
      direction: 'increase',
      previousRoundedKg: 10_300,
      currentRoundedKg: 11_200,
      absDeltaRoundedKg: 900,
    })
  })

  it('reports unchanged when both values round to the same tenth of a tonne', () => {
    expect(computeFootprintUpdateDelta(10_140, 10_060)).toEqual({
      direction: 'unchanged',
      previousRoundedKg: 10_100,
      currentRoundedKg: 10_100,
      absDeltaRoundedKg: 0,
    })
  })
})

describe('saveRefinedPreviousBilan / consumeRefinedPreviousBilan', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('returns the stored previousBilan once and removes it when simulationId matches', () => {
    saveRefinedPreviousBilan('sim-1', 11_500)

    expect(consumeRefinedPreviousBilan('sim-1')).toBe(11_500)
    expect(window.localStorage.length).toBe(0)
    expect(consumeRefinedPreviousBilan('sim-1')).toBeNull()
  })

  it('ignores and keeps entries belonging to another simulation', () => {
    saveRefinedPreviousBilan('sim-2', 9_800)

    expect(consumeRefinedPreviousBilan('sim-1')).toBeNull()
    expect(consumeRefinedPreviousBilan('sim-2')).toBe(9_800)
  })

  it('clears malformed stored entries and returns null', () => {
    saveRefinedPreviousBilan('sim-1', 11_500)
    const key = window.localStorage.key(0)!
    window.localStorage.setItem(key, 'not-json')

    expect(consumeRefinedPreviousBilan('sim-1')).toBeNull()
    expect(window.localStorage.length).toBe(0)
  })

  it('clears schema-invalid stored entries and returns null', () => {
    saveRefinedPreviousBilan('sim-1', 11_500)
    const key = window.localStorage.key(0)!
    window.localStorage.setItem(
      key,
      JSON.stringify({ simulationId: 'sim-1', previousBilan: 'bad' })
    )

    expect(consumeRefinedPreviousBilan('sim-1')).toBeNull()
    expect(window.localStorage.length).toBe(0)
  })
})
