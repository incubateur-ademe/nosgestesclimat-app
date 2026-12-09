import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createAnswerDrafts,
  type AnswerDrafts,
  type CommitScheduler,
  type Simulator,
} from '../index.ts'
import { createTestSimulator } from './testSimulator.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const CAR_PASSENGERS = 'transport . voiture . voyageurs' satisfies DottedName
const TWO_WHEELER_USER = 'transport . deux roues . usager' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const HOUSING_TYPE = 'logement . type' satisfies DottedName
const PUBLIC_TRANSPORT = 'transport . transports commun' satisfies DottedName
const BUS = 'transport . transports commun . bus . présent' satisfies DottedName
const DEVICES = 'divers . numérique . appareils' satisfies DottedName
const BREAKFAST =
  'alimentation . petit déjeuner . par jour' satisfies DottedName
const HOT_DRINKS = 'alimentation . boisson . chaude' satisfies DottedName

let simulator: Simulator
let answerDrafts: AnswerDrafts

const createSchedulerSpy = () => ({
  schedule: vi.fn<(delayMs: number) => void>(),
  cancel: vi.fn<() => void>(),
})

const editNumber = (
  question: DottedName,
  value: number | undefined,
  scheduler?: CommitScheduler
) => {
  const view = answerDrafts.getQuestion(question, scheduler)
  if (view.kind !== 'number') throw new Error(`Expected number for ${question}`)
  view.onChange(value)
}

beforeEach(() => {
  simulator = createTestSimulator()
  answerDrafts = createAnswerDrafts({ simulator })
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

describe('drafts and getQuestion scheduling', () => {
  it('stages a number edit with a 300ms delay when scheduled, and commits it on commitDraft', () => {
    const scheduler = createSchedulerSpy()
    editNumber(SURFACE, 85, scheduler)

    expect(scheduler.schedule).toHaveBeenCalledWith(300)
    expect(simulator.situation).toEqual({})
    expect(simulator.foldedSteps).toEqual([])
    expect(answerDrafts.getQuestion(SURFACE)).toMatchObject({
      kind: 'number',
      answer: 85,
    })

    answerDrafts.commitDraft(SURFACE)

    expect(answerDrafts.drafts).toEqual({})
    expect(simulator.situation).toEqual({ [SURFACE]: 85 })
    expect(simulator.foldedSteps).toEqual([SURFACE])
  })

  it('stages numberMosaic child edits with an 800ms delay while onNoneChange cancels and commits immediately', () => {
    const scheduler = createSchedulerSpy()
    const view = answerDrafts.getQuestion(DEVICES, scheduler)
    if (view.kind !== 'numberMosaic') throw new Error('Expected numberMosaic')

    view.onChildChange(view.mosaicChildren[0], 2)
    expect(scheduler.schedule).toHaveBeenCalledWith(800)
    expect(simulator.situation).toEqual({})
    expect(answerDrafts.drafts[DEVICES]).toBeDefined()

    view.onNoneChange(true)
    expect(scheduler.cancel).toHaveBeenCalledTimes(1)
    expect(answerDrafts.drafts[DEVICES]).toBeUndefined()
    expect(simulator.situation[view.mosaicChildren[0]]).toBe(0)
  })

  it('commits non-numeric questions immediately without staging a draft, and cancels any pending schedule', () => {
    const scheduler = createSchedulerSpy()

    const boolView = answerDrafts.getQuestion(TWO_WHEELER_USER, scheduler)
    if (boolView.kind !== 'boolean') throw new Error('Expected boolean')
    boolView.onChange(true)

    const choicesView = answerDrafts.getQuestion(HOUSING_TYPE, scheduler)
    if (choicesView.kind !== 'choices') throw new Error('Expected choices')
    choicesView.onChange('maison')

    const mosaicView = answerDrafts.getQuestion(PUBLIC_TRANSPORT, scheduler)
    if (mosaicView.kind !== 'selectMosaic') {
      throw new Error('Expected selectMosaic')
    }
    mosaicView.onChildChange(BUS, true)

    expect(scheduler.schedule).not.toHaveBeenCalled()
    expect(scheduler.cancel).toHaveBeenCalledTimes(3)
    expect(answerDrafts.drafts).toEqual({})
    expect(simulator.situation).toMatchObject({
      [TWO_WHEELER_USER]: 'oui',
      [HOUSING_TYPE]: "'maison'",
      [BUS]: 'oui',
    })
  })

  it('commits immediately without a scheduler even on numeric questions', () => {
    editNumber(SURFACE, 75)

    expect(answerDrafts.drafts).toEqual({})
    expect(simulator.situation).toEqual({ [SURFACE]: 75 })
    expect(simulator.foldedSteps).toEqual([SURFACE])
  })

  it('cancels a pending schedule and clears draft and situation via QuestionView.clearAnswer', () => {
    const scheduler = createSchedulerSpy()
    editNumber(SURFACE, 85, scheduler)

    answerDrafts.getQuestion(SURFACE, scheduler).clearAnswer()

    expect(scheduler.cancel).toHaveBeenCalledTimes(1)
    expect(answerDrafts.drafts[SURFACE]).toBeUndefined()
    expect(simulator.situation[SURFACE]).toBeUndefined()
  })

  it('ignores commitDraft when no draft is pending (e.g. cleared by a suggestion or clearAnswer)', () => {
    const scheduler = createSchedulerSpy()
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    editNumber(CAR_KM, 999, scheduler)
    answerDrafts.applySuggestion(CAR_KM, '2000km / an')

    expect(answerDrafts.drafts[CAR_KM]).toBeUndefined()
    expect(simulator.getRule(CAR_KM).answer).toEqual({
      kind: 'number',
      value: 2000,
    })

    answerDrafts.commitDraft(CAR_KM)
    expect(simulator.situation[CAR_KM]).toBe(2000)

    editNumber(CAR_KM, 500, scheduler)
    answerDrafts.clearAnswer(CAR_KM)
    expect(answerDrafts.drafts[CAR_KM]).toBeUndefined()
    answerDrafts.commitDraft(CAR_KM)
    expect(simulator.situation[CAR_KM]).toBeUndefined()
  })

  it('keeps drafts on other questions when answering or folding another question', () => {
    const scheduler = createSchedulerSpy()
    editNumber(SURFACE, 85, scheduler)
    simulator.foldQuestions([SURFACE])
    answerDrafts.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })

    expect(answerDrafts.drafts[SURFACE]).toEqual({ kind: 'number', value: 85 })

    answerDrafts.commitDraft(SURFACE)
    expect(simulator.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [SURFACE]: 85,
    })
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
