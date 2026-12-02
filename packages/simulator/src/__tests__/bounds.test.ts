import type { NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PLAFOND,
  DEFAULT_PLANCHER,
  getRuleBounds,
  isOutOfBounds,
} from '../bounds.ts'

const ruleWith = (rawNode: object) => ({ rawNode }) as NGCRuleNode

describe('getRuleBounds', () => {
  it('reads the numeric bounds of a rule', () => {
    expect(getRuleBounds(ruleWith({ plancher: 1, plafond: 10 }))).toEqual({
      plancher: 1,
      plafond: 10,
    })
  })

  it.each([
    ['no rule', undefined],
    ['no bound', ruleWith({})],
    [
      'a computed bound',
      ruleWith({ plancher: 'surface * 2', plafond: 'surface * 3' }),
    ],
  ])('falls back to the defaults with %s', (_, rule) => {
    expect(getRuleBounds(rule)).toEqual({
      plancher: DEFAULT_PLANCHER,
      plafond: DEFAULT_PLAFOND,
    })
  })
})

describe('isOutOfBounds', () => {
  const bounds = { plancher: 1, plafond: 10 }

  it.each([
    [0, true],
    [1, false],
    [10, false],
    [11, true],
  ])('%d is out of [1, 10]: %s', (value, expected) => {
    expect(isOutOfBounds(value, bounds)).toBe(expected)
  })
})
