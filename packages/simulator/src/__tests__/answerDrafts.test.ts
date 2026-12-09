import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createAnswerDrafts,
  createSimulator,
  type AnswerDraftMap,
  type AnswerDrafts,
  type CommitScheduler,
  type SimulationState,
  type Simulator,
} from '../index.ts'
import { createTestSimulator, testModel } from './testSimulator.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const TWO_WHEELER_USER = 'transport . deux roues . usager' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const HOUSING_TYPE = 'logement . type' satisfies DottedName
const PUBLIC_TRANSPORT = 'transport . transports commun' satisfies DottedName
const BUS = 'transport . transports commun . bus . présent' satisfies DottedName
const DEVICES = 'divers . numérique . appareils' satisfies DottedName

const noopScheduler: CommitScheduler = { schedule() {}, cancel() {} }

const createSchedulerSpy = () => ({
  schedule: vi.fn<(delayMs: number) => void>(),
  cancel: vi.fn<() => void>(),
})

describe('createAnswerDrafts', () => {
  it('binds external drafts/setDrafts and drops a draft when committed', () => {
    let state: SimulationState = { situation: {}, foldedSteps: [] }
    let draftMap: AnswerDraftMap = {}
    const setState = (updater: (prev: SimulationState) => SimulationState) => {
      state = updater(state)
    }
    const setDrafts = (updater: (prev: AnswerDraftMap) => AnswerDraftMap) => {
      draftMap = updater(draftMap)
    }

    const sim1 = createSimulator({ model: testModel, state, setState })
    const drafts1 = createAnswerDrafts({
      simulator: sim1,
      drafts: draftMap,
      setDrafts,
    })
    const surface = drafts1.getQuestion(SURFACE, noopScheduler)
    if (surface.kind !== 'number') throw new Error('Expected number')
    surface.onChange(85)

    expect(state.situation).toEqual({})
    expect(draftMap).toEqual({ [SURFACE]: { kind: 'number', value: 85 } })

    const drafts2 = createAnswerDrafts({
      simulator: sim1,
      drafts: draftMap,
      setDrafts,
    })
    expect(drafts2.getQuestion(SURFACE)).toMatchObject({
      kind: 'number',
      answer: 85,
    })
    expect(sim1.getRule(SURFACE).answer).toEqual({
      kind: 'number',
      value: undefined,
    })

    drafts2.commitDraft(SURFACE)

    expect(draftMap).toEqual({})
    expect(state.situation).toEqual({ [SURFACE]: 85 })
    expect(state.foldedSteps).toEqual([SURFACE])
  })

  it('works in standalone mode without external state or draft setters', () => {
    const simulator = createSimulator({ model: testModel })
    const answerDrafts = createAnswerDrafts({ simulator })

    const surface = answerDrafts.getQuestion(SURFACE, noopScheduler)
    if (surface.kind !== 'number') throw new Error('Expected number')
    surface.onChange(50)
    expect(simulator.situation).toEqual({})
    expect(answerDrafts.getQuestion(SURFACE)).toMatchObject({
      kind: 'number',
      answer: 50,
    })

    answerDrafts.commitDraft(SURFACE)
    expect(answerDrafts.drafts).toEqual({})
    expect(simulator.situation).toEqual({ [SURFACE]: 50 })
    expect(simulator.foldedSteps).toEqual([SURFACE])
  })
})

describe('drafts and getQuestion scheduling', () => {
  let simulator: Simulator
  let answerDrafts: AnswerDrafts

  const editNumber = (
    question: DottedName,
    value: number | undefined,
    scheduler?: CommitScheduler
  ) => {
    const view = answerDrafts.getQuestion(question, scheduler)
    if (view.kind !== 'number')
      throw new Error(`Expected number for ${question}`)
    view.onChange(value)
  }

  beforeEach(() => {
    simulator = createTestSimulator()
    answerDrafts = createAnswerDrafts({ simulator })
  })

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

    view.children[0].onChange(2)
    expect(scheduler.schedule).toHaveBeenCalledWith(800)
    expect(simulator.situation).toEqual({})
    expect(answerDrafts.drafts[DEVICES]).toBeDefined()

    view.onNoneChange(true)
    expect(scheduler.cancel).toHaveBeenCalledTimes(1)
    expect(answerDrafts.drafts[DEVICES]).toBeUndefined()
    expect(simulator.situation[view.children[0].dottedName]).toBe(0)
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
    const bus = mosaicView.children.find((child) => child.dottedName === BUS)
    if (!bus) throw new Error(`Expected ${BUS} in mosaic children`)
    bus.onChange(true)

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
