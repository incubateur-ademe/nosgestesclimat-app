import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import * as v from 'valibot'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearSpecialQuestionStorage,
  getSpecialQuestionStorageKey,
  readSpecialQuestionStorage,
  writeSpecialQuestionStorage,
} from '../specialQuestionStorage'

const SIMULATION_ID = 'simulation-id'
const QUESTION = 'logement . habitants' as DottedName
const STORAGE_KEY = getSpecialQuestionStorageKey(SIMULATION_ID, QUESTION)
const schema = v.object({ count: v.number() })
const fallback = { count: 0 }

describe('specialQuestionStorage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('uses a simulation-scoped key', () => {
    expect(STORAGE_KEY).toBe(`${SIMULATION_ID}::${QUESTION}`)
  })

  it('reads and writes validated data', () => {
    writeSpecialQuestionStorage({
      simulationId: SIMULATION_ID,
      question: QUESTION,
      value: { count: 2 },
    })

    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBe('{"count":2}')
    expect(
      readSpecialQuestionStorage({
        simulationId: SIMULATION_ID,
        question: QUESTION,
        schema,
        fallback,
      })
    ).toEqual({ count: 2 })
  })

  it('returns the fallback for absent, malformed or invalid data', () => {
    const read = () =>
      readSpecialQuestionStorage({
        simulationId: SIMULATION_ID,
        question: QUESTION,
        schema,
        fallback,
      })

    expect(read()).toEqual(fallback)

    safeLocalStorage.setItem(STORAGE_KEY, 'not-json')
    expect(read()).toEqual(fallback)

    safeLocalStorage.setItem(STORAGE_KEY, '{"count":"invalid"}')
    expect(read()).toEqual(fallback)
  })

  it('does not read, write or clear without a simulation id', () => {
    safeLocalStorage.setItem(STORAGE_KEY, '{"count":2}')
    const setItemSpy = vi.spyOn(safeLocalStorage, 'setItem')
    const removeItemSpy = vi.spyOn(safeLocalStorage, 'removeItem')

    expect(
      readSpecialQuestionStorage({
        simulationId: undefined,
        question: QUESTION,
        schema,
        fallback,
      })
    ).toEqual(fallback)

    writeSpecialQuestionStorage({
      simulationId: undefined,
      question: QUESTION,
      value: { count: 3 },
    })
    clearSpecialQuestionStorage({
      simulationId: undefined,
      question: QUESTION,
    })

    expect(setItemSpy).not.toHaveBeenCalled()
    expect(removeItemSpy).not.toHaveBeenCalled()
  })

  it('clears only the scoped key', () => {
    safeLocalStorage.setItem(STORAGE_KEY, '{"count":2}')
    safeLocalStorage.setItem('another-key', '{"count":3}')

    clearSpecialQuestionStorage({
      simulationId: SIMULATION_ID,
      question: QUESTION,
    })

    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(safeLocalStorage.getItem('another-key')).toBe('{"count":3}')
  })
})
