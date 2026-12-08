import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import { beforeEach, describe, expect, it } from 'vitest'
import { createSimulator, type Simulator } from '../simulator.ts'

const BREAKFAST =
  'alimentation . petit déjeuner . par jour' satisfies DottedName
const HOT_DRINKS = 'alimentation . boisson . chaude' satisfies DottedName

let simulator: Simulator

beforeEach(() => {
  simulator = createSimulator({
    rules: rules as never,
    situation: {},
    logger: { debug() {}, warn() {}, error() {} },
  })
})

describe('commitSuggestion', () => {
  it('writes the parts a selection suggestion names, and folds', () => {
    simulator.commitSuggestion(BREAKFAST, 'fruits et tartines')
    expect(simulator.situation).toMatchObject({
      'alimentation . petit déjeuner . tartine . présent': 'oui',
      'alimentation . petit déjeuner . fruits . présent': 'oui',
      'alimentation . petit déjeuner . yaourt . présent': 'non',
    })
    expect(simulator.foldedSteps).toEqual([BREAKFAST])
  })

  it('writes the numbers a number mosaic suggestion names', () => {
    simulator.commitSuggestion(HOT_DRINKS, 'un café')
    expect(simulator.situation).toMatchObject({
      'alimentation . boisson . chaude . café . nombre': 1,
      'alimentation . boisson . chaude . thé . nombre': 0,
    })
  })

  it('throws on an unknown suggestion name', () => {
    expect(() => simulator.commitSuggestion(HOT_DRINKS, 'inexistant')).toThrow()
  })
})
