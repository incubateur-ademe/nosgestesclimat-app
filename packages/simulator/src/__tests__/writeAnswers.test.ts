import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import { beforeEach, describe, expect, it } from 'vitest'
import { createSimulator, type Simulator } from '../simulator.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const CAR_PASSENGERS = 'transport . voiture . voyageurs' satisfies DottedName
const PUBLIC_TRANSPORT = 'transport . transports commun' satisfies DottedName
const BUS = 'transport . transports commun . bus . présent' satisfies DottedName
const NOTIFICATION =
  'transport . voiture . notif carburant' satisfies DottedName

let simulator: Simulator

beforeEach(() => {
  simulator = createSimulator({
    rules: rules as never,
    situation: {},
    logger: { debug() {}, warn() {}, error() {} },
  })
})

describe('answerQuestion', () => {
  it('commits the answers and folds their questions', () => {
    simulator.foldQuestions(['logement . type'])
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })

    expect(simulator.situation).toEqual({ [CAR_USER]: "'propriétaire'" })
    expect(simulator.foldedSteps).toEqual(['logement . type', CAR_USER])
  })

  it('keeps the answers committed before', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(CAR_KM, { kind: 'number', value: 1000 })

    expect(simulator.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [CAR_KM]: 1000,
    })
  })

  it('drops the answers and the folds an answer makes inapplicable', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(CAR_KM, { kind: 'number', value: 1000 })
    simulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })

    expect(simulator.situation).toEqual({ [CAR_USER]: "'jamais'" })
    expect(simulator.foldedSteps).toEqual([CAR_USER])
  })

  it('folds a mosaic, not its parts', () => {
    simulator.answerQuestion(PUBLIC_TRANSPORT, {
      kind: 'selectMosaic',
      none: false,
      parts: { [BUS]: true },
    })

    expect(simulator.situation).toMatchObject({
      [BUS]: 'oui',
      'transport . train . usager': 'non',
    })
    expect(simulator.foldedSteps).toEqual([PUBLIC_TRANSPORT])
  })

  it('writes without folding when fold is false', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(
      CAR_PASSENGERS,
      { kind: 'number', value: 2 },
      { fold: false }
    )

    expect(simulator.situation).toMatchObject({ [CAR_PASSENGERS]: 2 })
    expect(simulator.foldedSteps).toEqual([CAR_USER])
  })
})

describe('clearAnswer', () => {
  it('withdraws the answer and keeps the question folded', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(CAR_KM, { kind: 'number', value: 1000 })
    simulator.clearAnswer(CAR_KM)

    expect(simulator.situation).toEqual({ [CAR_USER]: "'propriétaire'" })
    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
  })

  it('withdraws a choice like any answer', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.clearAnswer(CAR_USER)

    expect(simulator.situation).toEqual({})
  })
})

describe('foldQuestions', () => {
  it('folds the questions once, in order, after the folded ones', () => {
    simulator.foldQuestions([CAR_USER])
    simulator.foldQuestions([CAR_KM, CAR_USER, CAR_KM])

    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
  })
})

describe('dismissNotification', () => {
  it('silences the notification without folding it', () => {
    simulator.foldQuestions([CAR_USER])
    simulator.dismissNotification(NOTIFICATION)

    expect(simulator.situation).toEqual({ [NOTIFICATION]: 0 })
    expect(simulator.foldedSteps).toEqual([CAR_USER])
  })
})
