import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import * as v from 'valibot'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  readSpecialQuestionStorage,
  writeSpecialQuestionStorage,
} from '../../../shared/specialQuestionStorage'
import { HousingMembersStorageSchema } from '../housingMembersStorage'

const SIMULATION_ID = 'simulation-id'
const QUESTION = 'logement . habitants' as DottedName

describe('housingMembersStorage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('reads and writes a strict member breakdown', () => {
    const details = {
      otherFullTimeMembers: 1,
      partTimeMembers: [
        { id: 'member-0', frequency: 'half' as const },
        { id: 'member-1' },
      ],
    }

    writeSpecialQuestionStorage({
      simulationId: SIMULATION_ID,
      question: QUESTION,
      value: details,
    })

    expect(
      readSpecialQuestionStorage({
        simulationId: SIMULATION_ID,
        question: QUESTION,
        schema: HousingMembersStorageSchema,
        fallback: null,
      })
    ).toEqual(details)
    expect(safeLocalStorage.getItem(`${SIMULATION_ID}::${QUESTION}`)).toBe(
      JSON.stringify(details)
    )
  })

  it('rejects extra fields and invalid member data', () => {
    expect(
      v.safeParse(HousingMembersStorageSchema, {
        otherFullTimeMembers: 1,
        partTimeMembers: [],
        inheritedTotal: 2.5,
      }).success
    ).toBe(false)

    expect(
      v.safeParse(HousingMembersStorageSchema, {
        otherFullTimeMembers: 1.5,
        partTimeMembers: [],
      }).success
    ).toBe(false)

    expect(
      v.safeParse(HousingMembersStorageSchema, {
        otherFullTimeMembers: 0,
        partTimeMembers: [{ id: '', frequency: 'half' }],
      }).success
    ).toBe(false)

    expect(
      v.safeParse(HousingMembersStorageSchema, {
        otherFullTimeMembers: 0,
        partTimeMembers: [
          { id: 'duplicate', frequency: 'half' },
          { id: 'duplicate', frequency: 'quarter' },
        ],
      }).success
    ).toBe(false)
  })

  it('rejects a stored breakdown above the housing capacity', () => {
    expect(
      v.safeParse(HousingMembersStorageSchema, {
        otherFullTimeMembers: 29,
        partTimeMembers: [{ id: 'member-0', frequency: 'weeksPerYear' }],
      }).success
    ).toBe(false)
  })
})
