import { describe, expect, it } from 'vitest'
import { getRules } from '../getRules.ts'
import { engine } from './engine.ts'

const rules = getRules({ engine, root: 'bilan' })

describe('getRules', () => {
  it('names the children of a mosaic in full', () => {
    expect(
      rules.everyMosaicChildrenWithParent['transport . transports commun']
    ).toEqual([
      'transport . train . usager',
      'transport . transports commun . métro ou tram . présent',
      'transport . transports commun . bus . présent',
      'transport . transports commun . car . présent',
      'transport . ferry . usager',
    ])
  })

  it('lists the questions and the notifications apart', () => {
    expect(rules.everyQuestions).toContain('logement . type')
    expect(rules.everyNotifications).toContain(
      'transport . voiture . notif carburant'
    )
    expect(rules.everyQuestions).not.toContain(
      'transport . voiture . notif carburant'
    )
  })

  it('keeps in the raw missing variables a question the empty situation misses', () => {
    expect(rules.rawMissingVariables).toHaveProperty(['logement . type'])
  })

  it('leaves out of the raw missing variables a question under a condition', () => {
    expect(rules.rawMissingVariables).not.toHaveProperty([
      'transport . voiture . km',
    ])
  })

  it('is empty without an engine', () => {
    expect(getRules({ engine: undefined, root: 'bilan' }).everyRules).toEqual(
      []
    )
  })
})
