import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  CAR_PASSENGERS,
  HOUSING_TYPE,
  LIVING_PLACE,
  PUBLIC_TRANSPORT,
  SURFACE,
} from '../../__tests__/questions.ts'
import { testModel } from '../../__tests__/testSimulator.ts'

describe('model.getRule', () => {
  it('returns static rule metadata without evaluated or dynamic fields', () => {
    const surface = testModel.getRule(SURFACE)

    expect(surface.category).toBe('logement')
    expect(surface.parent).toBe('logement')
    expect(surface.title).toBeTruthy()
    expect(surface.label).toBeTruthy()
    expect(surface.unit).toBe('m2')
    expect(surface.isInactive).toBe(false)
    expect(surface.hasChoices).toBe(false)
    expect(surface.mosaic).toBeUndefined()
    expect('value' in surface).toBe(false)
    expect('numericValue' in surface).toBe(false)
    expect('kind' in surface).toBe(false)
    expect('activeNotifications' in surface).toBe(false)

    const passengers = testModel.getRule(CAR_PASSENGERS)
    expect({ floor: passengers.floor, ceiling: passengers.ceiling }).toEqual({
      floor: 1,
      ceiling: 9,
    })

    expect(testModel.getRule(HOUSING_TYPE).hasChoices).toBe(true)
    expect(testModel.getRule(LIVING_PLACE).category).toBe('profil')
    expect(testModel.getRule(PUBLIC_TRANSPORT).mosaic).toMatchObject({
      type: 'selection',
    })
  })

  it('reports existence via hasRule and returns empty metadata for an unknown rule', () => {
    expect(testModel.hasRule(SURFACE)).toBe(true)
    expect(testModel.hasRule('nope' as DottedName)).toBe(false)

    const unknown = testModel.getRule('nope' as DottedName)
    expect(unknown.title).toBeUndefined()
    expect(unknown.category).toBeNull()
    expect(unknown.isInactive).toBe(false)
    expect(unknown.suggestions).toEqual([])
    expect(unknown.mosaic).toBeUndefined()
  })
})
