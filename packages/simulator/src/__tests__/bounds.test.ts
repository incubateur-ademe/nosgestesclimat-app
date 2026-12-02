import type { NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { DEFAULT_PLAFOND, DEFAULT_PLANCHER, getRuleBounds } from '../bounds.ts'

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
