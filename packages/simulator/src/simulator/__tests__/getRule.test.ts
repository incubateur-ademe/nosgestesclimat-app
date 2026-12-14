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
  it('returns static rule metadata without question-only fields', () => {
    const surface = simulator.getRule(SURFACE)

    expect(surface.category).toBe('logement')
    expect(surface.parent).toBe('logement')
    expect(surface.title).toBeTruthy()
    expect(surface.unit).toBe('m2')
    expect(surface.isInactive).toBe(false)
    expect('kind' in surface).toBe(false)
    expect('activeNotifications' in surface).toBe(false)
  })

  it('returns undefined value and 0 numericValue for an unknown rule', () => {
    const unknown = simulator.getRule('nope' as DottedName)

    expect(unknown.title).toBeUndefined()
    expect(unknown.value).toBeUndefined()
    expect(unknown.numericValue).toBe(0)
  })

  it('evaluates value and numericValue consistently for carbone and eau metrics', () => {
    const carbone = simulator.getRule('bilan', 'carbone')
    const eau = simulator.getRule('bilan', 'eau')

    expect(carbone.numericValue).toBeGreaterThan(0)
    expect(eau.numericValue).toBeGreaterThan(0)
    expect(eau.numericValue).not.toBe(carbone.numericValue)
    expect(eau.value).toBe(eau.numericValue)
    expect(simulator.getNumericValue('bilan', 'eau')).toBe(eau.numericValue)
  })
})
