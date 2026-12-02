import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { getQuestionKind } from '../getQuestionKind.ts'
import { engine } from './engine.ts'

const kindOf = (dottedName: DottedName) =>
  getQuestionKind({
    dottedName,
    rule: engine.getRule(dottedName),
    evaluation: engine.evaluate(dottedName),
  })

describe('getQuestionKind', () => {
  it.each([
    ['bilan', 'notQuestion'],
    ['logement . type', 'choices'],
    ['logement . surface', 'number'],
    ['transport . transports commun . bus . présent', 'boolean'],
    ['transport . transports commun', 'selectMosaic'],
    ['divers . numérique . appareils', 'numberMosaic'],
  ] as const)('reads %s as %s', (dottedName, kind) => {
    expect(kindOf(dottedName)).toBe(kind)
  })

  it('has no kind for a rule the model does not know', () => {
    expect(
      getQuestionKind({
        dottedName: 'nope' as DottedName,
        rule: undefined,
        evaluation: null,
      })
    ).toBeUndefined()
  })
})
