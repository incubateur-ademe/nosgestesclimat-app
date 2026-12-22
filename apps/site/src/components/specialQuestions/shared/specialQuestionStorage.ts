import logger from '@/logger/logger.browser'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { toError } from '@nosgestesclimat/core/lib/to-error'
import * as v from 'valibot'

interface StorageKeyOptions {
  simulationId: string | undefined
  question: DottedName
}

interface ReadStorageOptions<T> extends StorageKeyOptions {
  schema: v.GenericSchema<unknown, T>
  fallback: T
}

interface WriteStorageOptions<T> extends StorageKeyOptions {
  value: T
}

export function readSpecialQuestionStorage<T>({
  simulationId,
  question,
  schema,
  fallback,
}: ReadStorageOptions<T>): T {
  const key = resolveStorageKey({ simulationId, question })
  if (!key) return fallback

  const stored = safeLocalStorage.getItem(key)
  if (!stored) return fallback

  try {
    const result = v.safeParse(schema, JSON.parse(stored))
    return result.success ? result.output : fallback
  } catch (error) {
    logger.warn(toError(error), {
      scope: 'site.interaction.specialQuestionStorage',
    })
    return fallback
  }
}

export function writeSpecialQuestionStorage<T>({
  simulationId,
  question,
  value,
}: WriteStorageOptions<T>): void {
  const key = resolveStorageKey({ simulationId, question })
  if (!key) return

  safeLocalStorage.setItem(key, JSON.stringify(value))
}

export function clearSpecialQuestionStorage({
  simulationId,
  question,
}: StorageKeyOptions): void {
  const key = resolveStorageKey({ simulationId, question })
  if (!key) return

  safeLocalStorage.removeItem(key)
}

function resolveStorageKey({
  simulationId,
  question,
}: StorageKeyOptions): string | undefined {
  return simulationId
    ? getSpecialQuestionStorageKey(simulationId, question)
    : undefined
}

export function getSpecialQuestionStorageKey(
  simulationId: string,
  question: DottedName
): string {
  return `${simulationId}::${question}`
}
