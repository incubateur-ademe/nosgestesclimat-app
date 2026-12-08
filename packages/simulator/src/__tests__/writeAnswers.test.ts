import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import { beforeEach, describe, expect, it } from 'vitest'
import {
  answerQuestions,
  clearAnswer,
  commitAnswers,
  dismissNotification,
  foldQuestions,
} from '../writeAnswers.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const CAR_PASSENGERS = 'transport . voiture . voyageurs' satisfies DottedName
const PUBLIC_TRANSPORT = 'transport . transports commun' satisfies DottedName
const BUS = 'transport . transports commun . bus . présent' satisfies DottedName
const NOTIFICATION =
  'transport . voiture . notif carburant' satisfies DottedName

import { createSimulator, type Simulator } from '../simulator.ts'

let simulator: Simulator

beforeEach(() => {
  simulator = createSimulator({
    rules: rules as never,
    situation: {},
    logger: { debug() {}, warn() {}, error() {} },
  })
})

describe('answerQuestions', () => {
  it('commits the answers and folds their questions', () => {
    const update = answerQuestions(simulator, {
      [CAR_USER]: { kind: 'choices', value: 'propriétaire' },
    })

    expect(update.situation).toEqual({ [CAR_USER]: "'propriétaire'" })
    expect(update.foldedSteps?.(['logement . type'])).toEqual([
      'logement . type',
      CAR_USER,
    ])
  })

  it('keeps the answers committed before', () => {
    answerQuestions(simulator, {
      [CAR_USER]: { kind: 'choices', value: 'propriétaire' },
    })
    const update = answerQuestions(simulator, {
      [CAR_KM]: { kind: 'number', value: 1000 },
    })

    expect(update.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [CAR_KM]: 1000,
    })
  })

  it('drops the answers and the folds an answer makes inapplicable', () => {
    answerQuestions(simulator, {
      [CAR_USER]: { kind: 'choices', value: 'propriétaire' },
      [CAR_KM]: { kind: 'number', value: 1000 },
    })
    const update = answerQuestions(simulator, {
      [CAR_USER]: { kind: 'choices', value: 'jamais' },
    })

    expect(update.situation).toEqual({ [CAR_USER]: "'jamais'" })
    expect(update.foldedSteps?.([CAR_USER, CAR_KM])).toEqual([CAR_USER])
  })

  it('folds a mosaic, not its parts', () => {
    const update = answerQuestions(simulator, {
      [PUBLIC_TRANSPORT]: {
        kind: 'selectMosaic',
        none: false,
        parts: { [BUS]: true },
      },
    })

    expect(update.situation).toMatchObject({
      [BUS]: 'oui',
      'transport . train . usager': 'non',
    })
    expect(update.foldedSteps?.([])).toEqual([PUBLIC_TRANSPORT])
  })
})

describe('commitAnswers', () => {
  it('commits the answers without folding their questions', () => {
    answerQuestions(simulator, {
      [CAR_USER]: { kind: 'choices', value: 'propriétaire' },
    })
    const update = commitAnswers(simulator, {
      [CAR_PASSENGERS]: { kind: 'number', value: 2 },
    })

    expect(update.situation).toMatchObject({ [CAR_PASSENGERS]: 2 })
    expect(update.foldedSteps?.([CAR_USER])).toEqual([CAR_USER])
  })
})

describe('clearAnswer', () => {
  it('withdraws the answer and keeps the question folded', () => {
    answerQuestions(simulator, {
      [CAR_USER]: { kind: 'choices', value: 'propriétaire' },
      [CAR_KM]: { kind: 'number', value: 1000 },
    })
    const update = clearAnswer(simulator, { question: CAR_KM, kind: 'number' })

    expect(update.situation).toEqual({ [CAR_USER]: "'propriétaire'" })
    expect(update.foldedSteps?.([CAR_USER, CAR_KM])).toEqual([CAR_USER, CAR_KM])
  })

  it('withdraws a choice like any answer', () => {
    answerQuestions(simulator, {
      [CAR_USER]: { kind: 'choices', value: 'propriétaire' },
    })

    expect(
      clearAnswer(simulator, { question: CAR_USER, kind: 'choices' }).situation
    ).toEqual({})
  })
})

describe('foldQuestions', () => {
  it('folds the questions once, in order, after the folded ones', () => {
    expect(
      foldQuestions([CAR_KM, CAR_USER, CAR_KM]).foldedSteps?.([CAR_USER])
    ).toEqual([CAR_USER, CAR_KM])
  })
})

describe('dismissNotification', () => {
  it('silences the notification without folding it', () => {
    const update = dismissNotification(simulator, NOTIFICATION)

    expect(update.situation).toEqual({ [NOTIFICATION]: 0 })
    expect(update.foldedSteps?.([CAR_USER])).toEqual([CAR_USER])
  })
})
