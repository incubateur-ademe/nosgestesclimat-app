import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { clearedSituation, stateToSituation } from '../questionState.ts'

/** A stand-in rule name: the functions under test never read it. */
const QUESTION = 'question' as DottedName
const parts = [
  'mosaic . a',
  'mosaic . b',
  'mosaic . c',
] as unknown as DottedName[]

describe('answerToSituation', () => {
  it.each([
    [{ kind: 'boolean', value: true }, { question: 'oui' }],
    [{ kind: 'boolean', value: false }, { question: 'non' }],
    [{ kind: 'number', value: 0 }, { question: 0 }],
    [{ kind: 'choices', value: 'maison' }, { question: "'maison'" }],
    [{ kind: 'choices', value: "'maison'" }, { question: "'maison'" }],
  ] as const)('writes %j as %j', (answer, situation) => {
    expect(stateToSituation(QUESTION, answer)).toEqual(situation)
  })

  it('writes the selected parts of a mosaic yes and the others no', () => {
    expect(
      stateToSituation(
        QUESTION,
        { kind: 'selectMosaic', none: false, parts: { [parts[1]]: true } },
        parts
      )
    ).toEqual({ 'mosaic . a': 'non', 'mosaic . b': 'oui', 'mosaic . c': 'non' })
  })

  it('writes every part of a mosaic no for its none option', () => {
    expect(
      stateToSituation(
        QUESTION,
        { kind: 'selectMosaic', none: true, parts: {} },
        parts
      )
    ).toEqual({ 'mosaic . a': 'non', 'mosaic . b': 'non', 'mosaic . c': 'non' })
  })

  it('writes the parts left out of a number mosaic as zero', () => {
    expect(
      stateToSituation(
        QUESTION,
        { kind: 'numberMosaic', none: false, parts: { [parts[0]]: 2 } },
        parts
      )
    ).toEqual({ 'mosaic . a': 2, 'mosaic . b': 0, 'mosaic . c': 0 })
  })

  it('writes every part of a number mosaic zero for its none option', () => {
    expect(
      stateToSituation(
        QUESTION,
        { kind: 'numberMosaic', none: true, parts: {} },
        parts
      )
    ).toEqual({ 'mosaic . a': 0, 'mosaic . b': 0, 'mosaic . c': 0 })
  })
})

describe('clearedSituation', () => {
  it.each(['boolean', 'number', 'choices'] as const)(
    'withdraws a %s answer from the situation',
    (kind) => {
      expect(clearedSituation(QUESTION, kind)).toEqual({ question: undefined })
    }
  )

  it('withdraws every part of a mosaic', () => {
    expect(clearedSituation(QUESTION, 'selectMosaic', parts)).toEqual({
      'mosaic . a': undefined,
      'mosaic . b': undefined,
      'mosaic . c': undefined,
    })
  })
})
