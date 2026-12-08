import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it } from 'vitest'
import { getCommitDelay, type Simulator } from '../index.ts'
import { createTestSimulator } from './testSimulator.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const CAR_PASSENGERS = 'transport . voiture . voyageurs' satisfies DottedName
const TWO_WHEELER_USER = 'transport . deux roues . usager' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const HOUSING_TYPE = 'logement . type' satisfies DottedName
const PUBLIC_TRANSPORT = 'transport . transports commun' satisfies DottedName
const BUS = 'transport . transports commun . bus . présent' satisfies DottedName
const BREAKFAST =
  'alimentation . petit déjeuner . par jour' satisfies DottedName
const HOT_DRINKS = 'alimentation . boisson . chaude' satisfies DottedName

let simulator: Simulator

beforeEach(() => {
  simulator = createTestSimulator()
})

describe('answerQuestion', () => {
  it('round-trips a boolean answer and clears it on undefined', () => {
    expect(simulator.getRule(TWO_WHEELER_USER).isMissing).toBe(true)

    simulator.answerQuestion(TWO_WHEELER_USER, { kind: 'boolean', value: true })
    expect(simulator.situation).toEqual({ [TWO_WHEELER_USER]: 'oui' })
    expect(simulator.foldedSteps).toEqual([TWO_WHEELER_USER])
    expect(simulator.getRule(TWO_WHEELER_USER)).toMatchObject({
      isMissing: false,
      isFolded: true,
      answer: { kind: 'boolean', value: true },
    })

    simulator.answerQuestion(TWO_WHEELER_USER, {
      kind: 'boolean',
      value: false,
    })
    expect(simulator.situation).toEqual({ [TWO_WHEELER_USER]: 'non' })
    expect(simulator.getRule(TWO_WHEELER_USER).answer).toEqual({
      kind: 'boolean',
      value: false,
    })

    simulator.answerQuestion(TWO_WHEELER_USER, {
      kind: 'boolean',
      value: undefined,
    })
    expect(simulator.situation[TWO_WHEELER_USER]).toBeUndefined()
    expect(simulator.getRule(TWO_WHEELER_USER)).toMatchObject({
      isMissing: true,
      isFolded: true,
      answer: { kind: 'boolean', value: undefined },
    })
  })

  it('round-trips a numeric answer (including 0) and clears it on undefined', () => {
    simulator.answerQuestion(SURFACE, { kind: 'number', value: 0 })
    expect(simulator.situation).toEqual({ [SURFACE]: 0 })
    expect(simulator.getRule(SURFACE)).toMatchObject({
      isMissing: false,
      isFolded: true,
      answer: { kind: 'number', value: 0 },
    })

    simulator.answerQuestion(SURFACE, { kind: 'number', value: 75 })
    expect(simulator.getRule(SURFACE).answer).toEqual({
      kind: 'number',
      value: 75,
    })

    simulator.answerQuestion(SURFACE, { kind: 'number', value: undefined })
    expect(simulator.situation[SURFACE]).toBeUndefined()
    expect(simulator.getRule(SURFACE).isMissing).toBe(true)
  })

  it('round-trips a choices answer and handles already-quoted values', () => {
    simulator.answerQuestion(HOUSING_TYPE, {
      kind: 'choices',
      value: 'maison',
    })
    expect(simulator.situation).toEqual({ [HOUSING_TYPE]: "'maison'" })
    expect(simulator.getRule(HOUSING_TYPE).answer).toEqual({
      kind: 'choices',
      value: 'maison',
    })

    simulator.answerQuestion(HOUSING_TYPE, {
      kind: 'choices',
      value: "'appartement'",
    })
    expect(simulator.situation).toEqual({ [HOUSING_TYPE]: "'appartement'" })
    expect(simulator.getRule(HOUSING_TYPE).answer).toEqual({
      kind: 'choices',
      value: 'appartement',
    })

    simulator.answerQuestion(HOUSING_TYPE, {
      kind: 'choices',
      value: undefined,
    })
    expect(simulator.situation[HOUSING_TYPE]).toBeUndefined()
    expect(simulator.getRule(HOUSING_TYPE).isMissing).toBe(true)
  })

  it('keeps prior answers and appends the fold', () => {
    simulator.foldQuestions([HOUSING_TYPE])
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(CAR_KM, { kind: 'number', value: 1000 })

    expect(simulator.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [CAR_KM]: 1000,
    })
    expect(simulator.foldedSteps).toEqual([HOUSING_TYPE, CAR_USER, CAR_KM])
  })

  it('drops dependent answers and folds when a parent answer makes them inapplicable', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(CAR_KM, { kind: 'number', value: 1000 })
    simulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })

    expect(simulator.situation).toEqual({ [CAR_USER]: "'jamais'" })
    expect(simulator.foldedSteps).toEqual([CAR_USER])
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

describe('drafts', () => {
  it('stages a draft without touching the situation and commits it on commitDraft', () => {
    simulator.setDraft(SURFACE, { kind: 'number', value: 85 })

    expect(simulator.situation).toEqual({})
    expect(simulator.foldedSteps).toEqual([])
    expect(simulator.getRule(SURFACE).answer).toEqual({
      kind: 'number',
      value: 85,
    })

    simulator.commitDraft(SURFACE)

    expect(simulator.drafts).toEqual({})
    expect(simulator.situation).toEqual({ [SURFACE]: 85 })
    expect(simulator.foldedSteps).toEqual([SURFACE])
  })

  it('ignores commitDraft when no draft is pending (e.g. cleared by a suggestion or clearAnswer)', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.setDraft(CAR_KM, { kind: 'number', value: 999 })
    simulator.applySuggestion(CAR_KM, '2000km / an')

    expect(simulator.drafts[CAR_KM]).toBeUndefined()
    expect(simulator.getRule(CAR_KM).answer).toEqual({
      kind: 'number',
      value: 2000,
    })

    simulator.commitDraft(CAR_KM)
    expect(simulator.situation[CAR_KM]).toBe(2000)

    simulator.setDraft(CAR_KM, { kind: 'number', value: 500 })
    simulator.clearAnswer(CAR_KM)
    expect(simulator.drafts[CAR_KM]).toBeUndefined()
    simulator.commitDraft(CAR_KM)
    expect(simulator.situation[CAR_KM]).toBeUndefined()
  })

  it('keeps drafts on other questions when answering or folding another question', () => {
    simulator.setDraft(SURFACE, { kind: 'number', value: 85 })
    simulator.foldQuestions([SURFACE])
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })

    expect(simulator.drafts[SURFACE]).toEqual({ kind: 'number', value: 85 })

    simulator.commitDraft(SURFACE)
    expect(simulator.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [SURFACE]: 85,
    })
  })

  it('returns the commit delay per question kind', () => {
    expect(getCommitDelay('number')).toBe(300)
    expect(getCommitDelay('numberMosaic')).toBe(800)
    expect(getCommitDelay('boolean')).toBe(0)
    expect(getCommitDelay('choices')).toBe(0)
    expect(getCommitDelay('selectMosaic')).toBe(0)
    expect(getCommitDelay(undefined)).toBe(0)
  })
})

describe('clearAnswer', () => {
  it('withdraws a scalar answer and keeps the question folded', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.answerQuestion(CAR_KM, { kind: 'number', value: 1000 })
    simulator.clearAnswer(CAR_KM)

    expect(simulator.situation).toEqual({ [CAR_USER]: "'propriétaire'" })
    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
  })

  it('withdraws a choice answer', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.clearAnswer(CAR_USER)

    expect(simulator.situation).toEqual({})
  })

  it('withdraws every child of a mosaic and keeps the parent folded', () => {
    simulator.answerQuestion(PUBLIC_TRANSPORT, {
      kind: 'selectMosaic',
      none: false,
      children: { [BUS]: true },
    })
    simulator.clearAnswer(PUBLIC_TRANSPORT)

    expect(simulator.situation).toEqual({})
    expect(simulator.foldedSteps).toEqual([PUBLIC_TRANSPORT])
    expect(simulator.getRule(PUBLIC_TRANSPORT).isMissing).toBe(true)
  })
})

describe('foldQuestions', () => {
  it('folds questions once, in order, without writing answers', () => {
    simulator.foldQuestions([CAR_USER])
    simulator.foldQuestions([CAR_KM, CAR_USER, CAR_KM])

    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
    expect(simulator.situation).toEqual({})
  })
})

describe('applySuggestion', () => {
  it('writes a scalar suggestion and folds', () => {
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    simulator.applySuggestion(CAR_KM, '2000km / an')

    expect(simulator.situation[CAR_KM]).toBe(2000)
    expect(simulator.foldedSteps).toEqual([CAR_USER, CAR_KM])
  })

  it('writes the children of a selectMosaic suggestion and defaults the others to non', () => {
    simulator.applySuggestion(BREAKFAST, 'fruits et tartines')

    expect(simulator.situation).toMatchObject({
      'alimentation . petit déjeuner . tartine . présent': 'oui',
      'alimentation . petit déjeuner . fruits . présent': 'oui',
      'alimentation . petit déjeuner . yaourt . présent': 'non',
    })
    expect(simulator.foldedSteps).toEqual([BREAKFAST])
  })

  it('writes the numbers of a numberMosaic suggestion and defaults the others to 0', () => {
    simulator.applySuggestion(HOT_DRINKS, 'un café')

    expect(simulator.situation).toMatchObject({
      'alimentation . boisson . chaude . café . nombre': 1,
      'alimentation . boisson . chaude . thé . nombre': 0,
    })
    expect(simulator.foldedSteps).toEqual([HOT_DRINKS])
  })

  it('throws on an unknown suggestion label', () => {
    expect(() => simulator.applySuggestion(HOT_DRINKS, 'inexistant')).toThrow()
  })
})
