import { describe, expect, it } from 'vitest'
import { CAR_KM, CAR_USER, HOUSING_TYPE } from '../../__tests__/questions.ts'
import {
  createTestSimulator,
  testModel,
} from '../../__tests__/testSimulator.ts'
import {
  createSimulator,
  MAJOR_QUESTION_NAMESPACES,
  type SimulationState,
} from '../../index.ts'

describe('createSimulator', () => {
  it('binds external state/setState, merges writes in one tick, and resyncs on external reset', () => {
    let state: SimulationState = {
      situation: {},
      foldedSteps: [],
    }
    const setState = (next: SimulationState) => {
      state = next
    }

    const sim1 = createSimulator({
      model: testModel,
      state,
      setState,
      questionSelection: MAJOR_QUESTION_NAMESPACES,
    })
    sim1.answerQuestion(CAR_USER, { kind: 'choices', value: 'propriétaire' })
    sim1.answerQuestion(CAR_KM, { kind: 'number', value: 20_000 })

    expect(state.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [CAR_KM]: 20_000,
    })
    expect(state.foldedSteps).toEqual([CAR_USER, CAR_KM])

    const sim2 = createSimulator({
      model: testModel,
      state,
      setState,
      questionSelection: MAJOR_QUESTION_NAMESPACES,
    })
    const footprintWithCar = sim2.getNumericValue('bilan')

    state = { situation: {}, foldedSteps: [] }
    const sim3 = createSimulator({
      model: testModel,
      state,
      setState,
      questionSelection: MAJOR_QUESTION_NAMESPACES,
    })
    expect(sim3.getQuestion(CAR_KM).answer).toEqual({
      kind: 'number',
      value: undefined,
    })
    expect(sim3.getNumericValue('bilan')).not.toBe(footprintWithCar)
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
})
