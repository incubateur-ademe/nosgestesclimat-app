import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it } from 'vitest'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'
import type { Simulator } from '../../index.ts'

const SURFACE = 'logement . surface' satisfies DottedName

let simulator: Simulator

beforeEach(() => {
  simulator = createTestSimulator()
})

describe('getRule', () => {
  it('returns static rule metadata without evaluated or question-only fields', () => {
    const surface = simulator.getRule(SURFACE)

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
    const unknown = simulator.getRule('nope' as DottedName)

    expect(unknown.title).toBeUndefined()
    expect(unknown.category).toBeNull()
    expect(unknown.isInactive).toBe(false)
  })
})
