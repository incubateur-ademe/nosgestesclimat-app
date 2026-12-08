import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import { beforeEach, describe, expect, it } from 'vitest'
import { createSimulator, type Simulator } from '../simulator.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const BREAKFAST =
  'alimentation . petit déjeuner . par jour' satisfies DottedName

let simulator: Simulator

beforeEach(() => {
  simulator = createSimulator({
    rules: rules as never,
    situation: {},
    foldedSteps: [],
    logger: { debug() {}, warn() {}, error() {} },
  })
})

describe('the simulator owns the simulation state', () => {
  it('commit writes the situation and folds the question', () => {
    simulator.commit(CAR_USER, { kind: 'choices', value: 'propriétaire' })
    simulator.commit(CAR_KM, { kind: 'number', value: 1000 })
    expect(simulator.situation[CAR_KM]).toBe(1000)
    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
  })

  it('clear withdraws the answer and keeps the fold', () => {
    simulator.commit(CAR_USER, { kind: 'choices', value: 'propriétaire' })
    simulator.commit(CAR_KM, { kind: 'number', value: 1000 })
    simulator.clear(CAR_KM)
    expect(simulator.situation[CAR_KM]).toBeUndefined()
    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
  })

  it('fold moves past questions without answering', () => {
    simulator.fold([SURFACE])
    expect(simulator.foldedSteps).toEqual([SURFACE])
    expect(simulator.situation[SURFACE]).toBeUndefined()
  })

  it('commitSuggestion applies by name and folds', () => {
    simulator.commitSuggestion(BREAKFAST, 'fruits et tartines')
    expect(
      simulator.situation['alimentation . petit déjeuner . tartine . présent']
    ).toBe('oui')
    expect(simulator.foldedSteps).toEqual([BREAKFAST])
  })
})

describe('reads', () => {
  it('question returns the rule info and the form state derived from the situation', () => {
    simulator.commit(CAR_USER, { kind: 'choices', value: 'propriétaire' })
    simulator.commit(CAR_KM, { kind: 'number', value: 1000 })
    const question = simulator.question(CAR_KM)
    expect(question.kind).toBe('number')
    expect(question.state).toEqual({ kind: 'number', value: 1000 })
    expect(question.isFolded).toBe(true)
  })

  it('questions lists what remains once answered', () => {
    const before = simulator.questions()
    expect(before.remainingQuestions).toContain(SURFACE)
    expect(before.questionsByCategories).toHaveProperty('profil')
    simulator.commit(SURFACE, { kind: 'number', value: 25 })
    expect(simulator.questions().remainingQuestions).not.toContain(SURFACE)
  })

  it('value evaluates a rule numerically', () => {
    expect(simulator.value('bilan')).toBeGreaterThan(0)
  })
})
