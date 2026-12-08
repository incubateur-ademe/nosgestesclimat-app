import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import { beforeEach, describe, expect, it } from 'vitest'
import {
  createModel,
  createSimulator,
  type SimulationState,
  type Simulator,
} from '../simulator.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const BREAKFAST =
  'alimentation . petit déjeuner . par jour' satisfies DottedName

const silentLogger = { debug() {}, warn() {}, error() {} }

let simulator: Simulator

beforeEach(() => {
  simulator = createSimulator({
    rules: rules as never,
    situation: {},
    logger: silentLogger,
  })
})

describe('writes', () => {
  it('answerQuestion writes and folds by default', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    expect(simulator.situation).toEqual({ [CAR_USER]: "'propriétaire'" })
    expect(simulator.foldedSteps).toEqual([CAR_USER])
  })

  it('answerQuestion with fold: false keeps the question unfolded', () => {
    simulator.answerQuestion(
      CAR_USER,
      { kind: 'choices', value: 'propriétaire' },
      { fold: false }
    )
    expect(simulator.situation).toEqual({ [CAR_USER]: "'propriétaire'" })
    expect(simulator.foldedSteps).toEqual([])
  })

  it('clearAnswer withdraws the answer and keeps the fold', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(CAR_KM, { kind: 'number', value: 1000 })
    simulator.clearAnswer(CAR_KM)
    expect(simulator.situation[CAR_KM]).toBeUndefined()
    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
  })

  it('foldQuestions moves past questions without answering', () => {
    simulator.foldQuestions([SURFACE])
    expect(simulator.foldedSteps).toEqual([SURFACE])
    expect(simulator.situation[SURFACE]).toBeUndefined()
  })

  it('applySuggestion applies by name and folds', () => {
    simulator.applySuggestion(BREAKFAST, 'fruits et tartines')
    expect(
      simulator.situation['alimentation . petit déjeuner . tartine . présent']
    ).toBe('oui')
    expect(simulator.foldedSteps).toEqual([BREAKFAST])
  })
})

describe('reads', () => {
  it('getQuestion returns the rule info and the form state derived from the situation', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(CAR_KM, { kind: 'number', value: 1000 })
    const question = simulator.getQuestion(CAR_KM)
    expect(question.kind).toBe('number')
    expect(question.state).toEqual({ kind: 'number', value: 1000 })
    expect(question.isFolded).toBe(true)
  })

  it('getQuestions lists what remains once answered', () => {
    const before = simulator.getQuestions()
    expect(before.remainingQuestions).toContain(SURFACE)
    expect(before.questionsByCategories).toHaveProperty('profil')
    simulator.answerQuestion(SURFACE, { kind: 'number', value: 25 })
    expect(simulator.getQuestions().remainingQuestions).not.toContain(SURFACE)
  })

  it('getNumericValue evaluates a rule numerically', () => {
    expect(simulator.getNumericValue('bilan')).toBeGreaterThan(0)
  })
})

describe('external state binding', () => {
  it('reuses one compiled model and resyncs when external state changes', () => {
    const model = createModel({ rules: rules as never, logger: silentLogger })
    let state: SimulationState = { situation: {}, foldedSteps: [] }
    const setState = (updater: (prev: SimulationState) => SimulationState) => {
      state = updater(state)
    }

    const sim1 = createSimulator({ model, state, setState })
    sim1.answerQuestion(CAR_USER, { kind: 'choices', value: 'propriétaire' })
    sim1.answerQuestion(CAR_KM, { kind: 'number', value: 20_000 })

    expect(state.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [CAR_KM]: 20_000,
    })
    expect(state.foldedSteps).toEqual([CAR_USER, CAR_KM])

    const sim2 = createSimulator({ model, state, setState })
    const footprintWithCar = sim2.getNumericValue('bilan')

    state = { situation: {}, foldedSteps: [] }
    const sim3 = createSimulator({ model, state, setState })
    expect(sim3.getQuestion(CAR_KM).state).toEqual({
      kind: 'number',
      value: undefined,
    })
    expect(sim3.getNumericValue('bilan')).not.toBe(footprintWithCar)
  })
})
