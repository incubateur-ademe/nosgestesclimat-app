import logger from '@/logger/logger.browser'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { AirplaneTravelSchema } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.schema'
import { toError } from '@nosgestesclimat/core/lib/to-error'
import * as v from 'valibot'

import type { AirplaneTravels } from '../airplaneTravel/types'

export const getAirplaneTravelStorageKey = (
  simulationId: string,
  question: DottedName
): string => `${simulationId}::${question}`

const parseStoredTravels = (stored: string | null): AirplaneTravels => {
  if (!stored) return []

  try {
    const parsed: unknown = JSON.parse(stored)
    return Array.isArray(parsed)
      ? parsed.filter((travel) => v.is(AirplaneTravelSchema, travel))
      : []
  } catch (error) {
    logger.warn(toError(error), {
      scope: 'site.interaction.airplaneTravelStorage',
    })
    return []
  }
}

export const readStoredTravels = (key: string | undefined): AirplaneTravels =>
  key ? parseStoredTravels(safeLocalStorage.getItem(key)) : []

export const writeStoredTravels = (
  key: string | undefined,
  travels: AirplaneTravels
): void => {
  if (!key) return
  safeLocalStorage.setItem(key, JSON.stringify(travels))
}
