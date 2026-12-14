import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  createTestSimulator,
  testModel,
} from '../../__tests__/testSimulator.ts'
import { createSimulator, type SimulationState } from '../../index.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const HOUSING_TYPE = 'logement . type' satisfies DottedName

describe('createSimulator', () => {
  it('binds external state/setState, merges writes in one tick, and resyncs on external reset', () => {
    let state: SimulationState = {
      situation: {},
      foldedSteps: [],
      status: 'not_started',
    }
    const setState = (updater: (prev: SimulationState) => SimulationState) => {
      state = updater(state)
    }

    const sim1 = createSimulator({ model: testModel, state, setState })
    sim1.answerQuestion(CAR_USER, { kind: 'choices', value: 'propriétaire' })
    sim1.answerQuestion(CAR_KM, { kind: 'number', value: 20_000 })

    expect(state.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [CAR_KM]: 20_000,
    })
    expect(state.foldedSteps).toEqual([CAR_USER, CAR_KM])
    expect(state.status).toBe('answering_major_questions')

    const sim2 = createSimulator({ model: testModel, state, setState })
    const footprintWithCar = sim2.getNumericValue('bilan')

    state = { situation: {}, foldedSteps: [], status: 'not_started' }
    const sim3 = createSimulator({ model: testModel, state, setState })
    expect(sim3.getQuestion(CAR_KM).answer).toEqual({
      kind: 'number',
      value: undefined,
    })
    expect(sim3.getNumericValue('bilan')).not.toBe(footprintWithCar)
  })

  it('isolates reads and writes between two simulators sharing the same compiled model', () => {
    const simA = createSimulator({ model: testModel })
    const simB = createSimulator({ model: testModel })

    simA.answerQuestion(CAR_USER, { kind: 'choices', value: 'propriétaire' })
    simB.answerQuestion(SURFACE, { kind: 'number', value: 120 })

    expect(simA.situation).toEqual({ [CAR_USER]: "'propriétaire'" })
    expect(simB.situation).toEqual({ [SURFACE]: 120 })
    expect(simA.isNotApplicable(CAR_KM)).toBe(false)
    expect(simB.getQuestion(SURFACE).value).toBe(120)
    expect(simA.getNumericValue('bilan')).not.toBe(
      simB.getNumericValue('bilan')
    )
  })

  it('reports whether a rule exists via hasRule', () => {
    const simulator = createTestSimulator()
    expect(simulator.hasRule(SURFACE)).toBe(true)
    expect(simulator.hasRule('nope' as DottedName)).toBe(false)
  })

  it('reports when a rule becomes not applicable via isNotApplicable', () => {
    const simulator = createTestSimulator()
    simulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })
    expect(simulator.isNotApplicable(CAR_KM)).toBe(true)

    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    expect(simulator.isNotApplicable(CAR_KM)).toBe(false)
  })

  it('evaluates numeric values for carbone and eau metrics and returns 0 for non-numeric rules', () => {
    const simulator = createTestSimulator()
    const carbone = simulator.getNumericValue('bilan', 'carbone')
    const eau = simulator.getNumericValue('bilan', 'eau')

    expect(carbone).toBeGreaterThan(0)
    expect(eau).toBeGreaterThan(0)
    expect(eau).not.toBe(carbone)
    expect(simulator.getNumericValue(HOUSING_TYPE)).toBe(0)
  })

  it('folds questions once, in order, without writing answers via foldQuestions', () => {
    const simulator = createTestSimulator()
    simulator.foldQuestions([CAR_USER])
    simulator.foldQuestions([CAR_KM, CAR_USER, CAR_KM])

    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
    expect(simulator.situation).toEqual({})
  })

  it('derives and synchronously updates lifecycle status without retrograding completed simulations', () => {
    let state: SimulationState = {
      situation: {},
      foldedSteps: [],
      status: 'not_started',
    }
    const setState = (updater: (prev: SimulationState) => SimulationState) => {
      state = updater(state)
    }

    const simulator = createSimulator({ model: testModel, state, setState })
    expect(simulator.status).toBe('not_started')

    const allQuestions = simulator.getQuestions().relevantQuestions
    const lastQuestion = allQuestions.at(-1)!

    simulator.foldQuestions(allQuestions.slice(0, -1))
    expect(simulator.status).toBe('answering_major_questions')
    expect(state.status).toBe('answering_major_questions')

    simulator.foldQuestions([lastQuestion])
    expect(simulator.status).toBe('full_result_seen')
    expect(state.status).toBe('full_result_seen')

    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    expect(simulator.getQuestions().remainingQuestions.length).toBeGreaterThan(
      0
    )
    expect(simulator.status).toBe('full_result_seen')
    expect(state.status).toBe('full_result_seen')

    const reopened = createSimulator({
      model: testModel,
      state: { situation: {}, foldedSteps: [], status: 'full_result_seen' },
    })
    expect(reopened.status).toBe('full_result_seen')
  })
})
