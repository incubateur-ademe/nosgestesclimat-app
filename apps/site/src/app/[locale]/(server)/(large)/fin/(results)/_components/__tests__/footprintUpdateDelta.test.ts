import { REFINED_SIMULATION_PREVIOUS_BILAN_KEY } from '@/constants/storage'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  computeFootprintUpdateDelta,
  consumeRefinedPreviousBilan,
} from '../footprintUpdateDelta'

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

describe('consumeRefinedPreviousBilan', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('returns the stored previousBilan once and removes the key when simulationId matches', () => {
    window.localStorage.setItem(
      REFINED_SIMULATION_PREVIOUS_BILAN_KEY,
      JSON.stringify({ simulationId: 'sim-1', previousBilan: 11_500 })
    )

    expect(consumeRefinedPreviousBilan('sim-1')).toBe(11_500)
    expect(
      window.localStorage.getItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
    ).toBeNull()
    expect(consumeRefinedPreviousBilan('sim-1')).toBeNull()
  })

  it('ignores and keeps entries belonging to another simulation', () => {
    const raw = JSON.stringify({ simulationId: 'sim-2', previousBilan: 9_800 })
    window.localStorage.setItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY, raw)

    expect(consumeRefinedPreviousBilan('sim-1')).toBeNull()
    expect(
      window.localStorage.getItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
    ).toBe(raw)
  })

  it('clears malformed JSON entries and returns null', () => {
    window.localStorage.setItem(
      REFINED_SIMULATION_PREVIOUS_BILAN_KEY,
      'not-json'
    )

    expect(consumeRefinedPreviousBilan('sim-1')).toBeNull()
    expect(
      window.localStorage.getItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
    ).toBeNull()
  })
})
