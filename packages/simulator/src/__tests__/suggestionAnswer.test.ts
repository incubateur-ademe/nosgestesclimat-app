import type {
  DottedName,
  SuggestionValue,
} from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { suggestionAnswer } from '../suggestionAnswer.ts'
import { engine } from './engine.ts'

const parsedRules = engine.getParsedRules()
const question = 'transport . voiture . km' satisfies DottedName

describe('suggestionAnswer', () => {
  it.each([
    ['boolean', 'oui', { kind: 'boolean', value: true }],
    ['boolean', 'non', { kind: 'boolean', value: false }],
    ['number', 2000, { kind: 'number', value: 2000 }],
    [
      'choices',
      "'électrique'" as SuggestionValue,
      { kind: 'choices', value: "'électrique'" },
    ],
  ] as const)('gives a %s answer from %s', (kind, value, expected) => {
    expect(suggestionAnswer({ question, kind, value, parsedRules })).toEqual(
      expected
    )
  })

  it.each([
    ['boolean', 2000],
    ['number', 'oui'],
    ['notQuestion', 2000],
    [undefined, 2000],
  ] as const)('gives no %s answer from %s', (kind, value) => {
    expect(
      suggestionAnswer({ question, kind, value, parsedRules })
    ).toBeUndefined()
  })

  it('selects the parts a selection mosaic suggestion sets to oui, named in full', () => {
    const breakfast =
      'alimentation . petit déjeuner . par jour' satisfies DottedName

    expect(
      suggestionAnswer({
        question: breakfast,
        kind: 'selectMosaic',
        value: {
          'tartine . présent': 'oui',
          'fruits . présent': 'oui',
          'yaourt . présent': 'non',
        },
        parsedRules,
      })
    ).toEqual({
      kind: 'selectMosaic',
      none: false,
      parts: {
        'alimentation . petit déjeuner . tartine . présent': true,
        'alimentation . petit déjeuner . fruits . présent': true,
        'alimentation . petit déjeuner . yaourt . présent': false,
      },
    })
  })

  it('keeps the numbers of a number mosaic suggestion, named in full', () => {
    const hotDrinks = 'alimentation . boisson . chaude' satisfies DottedName

    expect(
      suggestionAnswer({
        question: hotDrinks,
        kind: 'numberMosaic',
        value: { 'café . nombre': 1, 'thé . nombre': 0 },
        parsedRules,
      })
    ).toEqual({
      kind: 'numberMosaic',
      none: false,
      parts: {
        'alimentation . boisson . chaude . café . nombre': 1,
        'alimentation . boisson . chaude . thé . nombre': 0,
      },
    })
  })
})
