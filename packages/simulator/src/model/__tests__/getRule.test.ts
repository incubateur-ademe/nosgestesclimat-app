import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { testModel } from '../../__tests__/testSimulator.ts'

const SURFACE = 'logement . surface' satisfies DottedName

describe('model.getRule', () => {
  it('returns static rule metadata without evaluated or question-only fields', () => {
    const surface = testModel.getRule(SURFACE)

    expect(surface.category).toBe('logement')
    expect(surface.parent).toBe('logement')
    expect(surface.title).toBeTruthy()
    expect(surface.unit).toBe('m2')
    expect(surface.isInactive).toBe(false)
    expect('value' in surface).toBe(false)
    expect('numericValue' in surface).toBe(false)
    expect('kind' in surface).toBe(false)
    expect('activeNotifications' in surface).toBe(false)
  })

  it('returns undefined metadata for an unknown rule', () => {
    const unknown = testModel.getRule('nope' as DottedName)

    expect(unknown.title).toBeUndefined()
    expect(unknown.category).toBeNull()
    expect(unknown.isInactive).toBe(false)
  })
})
