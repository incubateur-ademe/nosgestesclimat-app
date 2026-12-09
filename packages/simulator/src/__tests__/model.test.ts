import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import { beforeEach, describe, expect, it } from 'vitest'
import {
  createAnswerDrafts,
  createModel,
  createSimulator,
  type Simulator,
} from '../index.ts'
import { createTestSimulator, silentLogger } from './testSimulator.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const HOUSING_TYPE = 'logement . type' satisfies DottedName
const HOT_DRINKS = 'alimentation . boisson . chaude' satisfies DottedName

let simulator: Simulator

beforeEach(() => {
  simulator = createTestSimulator()
})

describe('model', () => {
  it('reports whether a rule exists', () => {
    expect(simulator.hasRule(SURFACE)).toBe(true)
    expect(simulator.hasRule('nope' as DottedName)).toBe(false)
  })

  it('reports when a rule becomes not applicable', () => {
    simulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })
    expect(simulator.isNotApplicable(CAR_KM)).toBe(true)

    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    expect(simulator.isNotApplicable(CAR_KM)).toBe(false)
  })

  it('evaluates numeric values and rule value consistently for carbone and eau metrics', () => {
    const carbone = simulator.getRule('bilan', 'carbone')
    const eau = simulator.getRule('bilan', 'eau')

    expect(carbone.numericValue).toBeGreaterThan(0)
    expect(eau.numericValue).toBeGreaterThan(0)
    expect(eau.numericValue).not.toBe(carbone.numericValue)
    expect(eau.value).toBe(eau.numericValue)
    expect(simulator.getNumericValue('bilan', 'eau')).toBe(eau.numericValue)
    expect(simulator.getNumericValue(HOUSING_TYPE)).toBe(0)
  })

  it('reuses the cached question model on draft edits and invalidates on each committed answer', () => {
    const answerDrafts = createAnswerDrafts({ simulator })
    const initial = simulator.getQuestions()

    const surface = answerDrafts.getQuestion(SURFACE, {
      schedule() {},
      cancel() {},
    })
    if (surface.kind !== 'number') throw new Error('Expected number')
    surface.onChange(85)
    expect(simulator.getQuestions()).toBe(initial)

    answerDrafts.commitDraft(SURFACE)
    const afterSurface = simulator.getQuestions()
    expect(afterSurface).not.toBe(initial)
    expect(afterSurface.remainingQuestions).not.toContain(SURFACE)

    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    const afterCar = simulator.getQuestions()
    expect(afterCar).not.toBe(afterSurface)
    expect(afterCar.remainingQuestions).toContain(CAR_KM)
  })

  it('scopes getQuestions to a custom root', () => {
    const model = createModel({
      rules: rules as never,
      root: 'transport',
      logger: silentLogger,
    })
    const sim = createSimulator({ model })

    const { remainingQuestions } = sim.getQuestions()
    expect(remainingQuestions).toContain(CAR_USER)
    expect(remainingQuestions).not.toContain(HOT_DRINKS)
  })
})
