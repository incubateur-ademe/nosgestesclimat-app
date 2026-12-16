import { beforeEach, describe, expect, it } from 'vitest'
import {
  BREAKFAST,
  CAR_KM,
  CAR_USER,
  HIDDEN_FURNITURE,
  HOT_DRINKS,
} from '../../__tests__/questions.ts'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'
import type { Simulator } from '../../index.ts'

let simulator: Simulator

beforeEach(() => {
  simulator = createTestSimulator()
})

describe('getSuggestionAnswer', () => {
  it('resolves a scalar suggestion and writes it as an answer', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(
      CAR_KM,
      simulator.getSuggestionAnswer(CAR_KM, '2000km / an')
    )

    expect(simulator.situation[CAR_KM]).toBe(2000)
    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
  })

  it('resolves the children of a selectMosaic suggestion and defaults the others to non', () => {
    simulator.answerQuestion(
      BREAKFAST,
      simulator.getSuggestionAnswer(BREAKFAST, 'fruits et tartines')
    )

    expect(simulator.situation).toMatchObject({
      'alimentation . petit déjeuner . tartine . présent': 'oui',
      'alimentation . petit déjeuner . fruits . présent': 'oui',
      'alimentation . petit déjeuner . yaourt . présent': 'non',
    })
    expect(simulator.foldedSteps).toEqual([BREAKFAST])
  })

  it('resolves the numbers of a numberMosaic suggestion and defaults the others to 0', () => {
    simulator.answerQuestion(
      HOT_DRINKS,
      simulator.getSuggestionAnswer(HOT_DRINKS, 'un café')
    )

    expect(simulator.situation).toMatchObject({
      'alimentation . boisson . chaude . café . nombre': 1,
      'alimentation . boisson . chaude . thé . nombre': 0,
    })
    expect(simulator.foldedSteps).toEqual([HOT_DRINKS])
  })

  it('resolves a mosaic suggestion with a string value as the none answer', () => {
    expect(
      simulator.getSuggestionAnswer(HIDDEN_FURNITURE, 'option aucun')
    ).toEqual({ kind: 'numberMosaic', none: true, children: {} })

    simulator.answerQuestion(
      HIDDEN_FURNITURE,
      simulator.getSuggestionAnswer(HIDDEN_FURNITURE, 'option aucun')
    )
    const values = Object.values(simulator.situation)
    expect(values.length).toBeGreaterThan(0)
    expect(values.every((value) => value === 0)).toBe(true)
  })

  it('throws on an unknown suggestion label', () => {
    expect(() =>
      simulator.getSuggestionAnswer(HOT_DRINKS, 'inexistant')
    ).toThrow()
  })
})
