import { REFINED_SIMULATION_PREVIOUS_BILAN_KEY } from '@/constants/storage'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'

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

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    safeLocalStorage.removeItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
    return null
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('simulationId' in parsed) ||
    !('previousBilan' in parsed) ||
    typeof parsed.simulationId !== 'string' ||
    typeof parsed.previousBilan !== 'number' ||
    !Number.isFinite(parsed.previousBilan)
  ) {
    safeLocalStorage.removeItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
    return null
  }

  if (parsed.simulationId !== simulationId) return null

  safeLocalStorage.removeItem(REFINED_SIMULATION_PREVIOUS_BILAN_KEY)
  return parsed.previousBilan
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
