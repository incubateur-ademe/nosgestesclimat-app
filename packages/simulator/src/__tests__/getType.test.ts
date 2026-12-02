import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import getType from '../getType.ts'
import { engine } from './engine.ts'

const typeOf = (dottedName: DottedName) =>
  getType({
    dottedName,
    rule: engine.getRule(dottedName),
    evaluation: engine.evaluate(dottedName),
  })

describe('getType', () => {
  it.each([
    ['bilan', 'notQuestion'],
    ['logement . type', 'choices'],
    ['logement . surface', 'number'],
    ['transport . transports commun . bus . présent', 'boolean'],
    ['transport . transports commun', 'selectMosaic'],
    ['divers . numérique . appareils', 'numberMosaic'],
  ] as const)('reads %s as %s', (dottedName, type) => {
    expect(typeOf(dottedName)).toBe(type)
  })

  it('has no type for a rule the model does not know', () => {
    expect(
      getType({
        dottedName: 'nope' as DottedName,
        rule: undefined,
        evaluation: null,
      })
    ).toBeUndefined()
  })
})
