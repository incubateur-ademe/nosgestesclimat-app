import { REFINED_SIMULATION_PREVIOUS_BILAN_KEY } from '@/constants/storage'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import * as v from 'valibot'

const RefinedPreviousBilanSchema = v.object({
  simulationId: v.string(),
  previousBilan: v.pipe(v.number(), v.finite()),
})

export type FootprintUpdateDirection = 'decrease' | 'increase' | 'unchanged'

export interface FootprintUpdateDelta {
  direction: FootprintUpdateDirection
  previousRoundedKg: number
  currentRoundedKg: number
  absDeltaRoundedKg: number
}

/** Reads and consumes the pre-refinement carbon footprint recorded for `simulationId`, if any. */
export function consumeRefinedPreviousBilan(
  simulationId: string
): number | null {
  const raw = safeLocalStorage.getItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
  if (!raw) return null

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    safeLocalStorage.removeItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
    return null
  }

  const parsed = v.safeParse(RefinedPreviousBilanSchema, json)
  if (!parsed.success) {
    safeLocalStorage.removeItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
    return null
  }

  if (parsed.output.simulationId !== simulationId) return null

  safeLocalStorage.removeItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
  return parsed.output.previousBilan
}

/** Computes the refinement delta from values rounded to 0.1 t so displayed numbers stay consistent. */
export function computeFootprintUpdateDelta(
  previousKg: number,
  currentKg: number
): FootprintUpdateDelta {
  const previousTenths = Math.round(previousKg / 100)
  const currentTenths = Math.round(currentKg / 100)
  const deltaTenths = currentTenths - previousTenths

  const direction: FootprintUpdateDirection =
    deltaTenths < 0 ? 'decrease' : deltaTenths > 0 ? 'increase' : 'unchanged'

  return {
    direction,
    previousRoundedKg: previousTenths * 100,
    currentRoundedKg: currentTenths * 100,
    absDeltaRoundedKg: Math.abs(deltaTenths) * 100,
  }
}
