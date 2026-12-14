import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'
import {
  createAnswerDrafts,
  type AnswerDrafts,
  type CommitScheduler,
  type Simulator,
} from '../../index.ts'

const CAR_PASSENGERS = 'transport . voiture . voyageurs' satisfies DottedName
const TWO_WHEELER_USER = 'transport . deux roues . usager' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const HOUSING_TYPE = 'logement . type' satisfies DottedName
const PUBLIC_TRANSPORT = 'transport . transports commun' satisfies DottedName
const BUS = 'transport . transports commun . bus . présent' satisfies DottedName
const DEVICES = 'divers . numérique . appareils' satisfies DottedName
const PHONE =
  'divers . numérique . appareils . téléphone . nombre' satisfies DottedName
const TV = 'divers . numérique . appareils . TV . nombre' satisfies DottedName

const noopScheduler: CommitScheduler = { schedule() {}, cancel() {} }

const createSchedulerSpy = () => ({
  schedule: vi.fn<(delayMs: number) => void>(),
  cancel: vi.fn<() => void>(),
})

let simulator: Simulator
let answerDrafts: AnswerDrafts

const editNumber = (
  question: DottedName,
  value: number | undefined,
  scheduler?: CommitScheduler
) => {
  const view = answerDrafts.getQuestion(question, scheduler)
  if (view.kind !== 'number') throw new Error(`Expected number for ${question}`)
  view.onChange(value)
}

const editMosaicNumber = (
  child: DottedName,
  value: number | undefined,
  scheduler?: CommitScheduler
) => {
  const view = answerDrafts.getQuestion(DEVICES, scheduler)
  if (view.kind !== 'numberMosaic') throw new Error('Expected numberMosaic')
  const entry = view.children.find((item) => item.dottedName === child)
  if (!entry) throw new Error(`Expected ${child} in mosaic children`)
  entry.onChange(value)
}

beforeEach(() => {
  simulator = createTestSimulator()
  answerDrafts = createAnswerDrafts({ simulator })
})

describe('getQuestion', () => {
  it('returns undefined kind for an unknown rule and notQuestion for a non-question rule', () => {
    const unknown = answerDrafts.getQuestion('nope' as DottedName)
    expect(unknown.kind).toBeUndefined()
    expect(unknown.category).toBeNull()
    expect(unknown.outOfBoundsQuestions).toEqual([])

    const bilan = answerDrafts.getQuestion('bilan')
    expect(bilan.kind).toBe('notQuestion')
    expect(bilan.category).toBeNull()
    expect(answerDrafts.getQuestion(SURFACE).category).toBe('logement')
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

  it('stages numberMosaic child edits with an 800ms delay while onNoneChange schedules with 0ms', () => {
    const scheduler = createSchedulerSpy()
    const view = answerDrafts.getQuestion(DEVICES, scheduler)
    if (view.kind !== 'numberMosaic') throw new Error('Expected numberMosaic')

    view.children[0].onChange(2)
    expect(scheduler.schedule).toHaveBeenCalledWith(800)
    expect(simulator.situation).toEqual({})
    expect(answerDrafts.drafts[DEVICES]).toBeDefined()

    view.onNoneChange(true)
    expect(scheduler.schedule).toHaveBeenLastCalledWith(0)
    expect(answerDrafts.drafts[DEVICES]).toEqual({
      kind: 'numberMosaic',
      none: true,
      children: {},
    })

    answerDrafts.commitDraft(DEVICES)
    expect(answerDrafts.drafts[DEVICES]).toBeUndefined()
    expect(simulator.situation[view.children[0].dottedName]).toBe(0)
  })

  it('stages non-numeric questions with a 0ms delay when scheduled, and commits them on commitDraft', () => {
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

    expect(scheduler.schedule).toHaveBeenCalledTimes(3)
    expect(scheduler.schedule).toHaveBeenNthCalledWith(1, 0)
    expect(scheduler.schedule).toHaveBeenNthCalledWith(2, 0)
    expect(scheduler.schedule).toHaveBeenNthCalledWith(3, 0)
    expect(simulator.situation).toEqual({})

    answerDrafts.commitDraft(TWO_WHEELER_USER)
    answerDrafts.commitDraft(HOUSING_TYPE)
    answerDrafts.commitDraft(PUBLIC_TRANSPORT)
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

  it('cancels a pending schedule and clears draft and situation via clearAnswer', () => {
    const scheduler = createSchedulerSpy()
    editNumber(SURFACE, 85, scheduler)

    answerDrafts.getQuestion(SURFACE, scheduler).clearAnswer()

    expect(scheduler.cancel).toHaveBeenCalledTimes(1)
    expect(answerDrafts.drafts[SURFACE]).toBeUndefined()
    expect(simulator.situation[SURFACE]).toBeUndefined()
  })

  it('reports outOfBoundsQuestions on staged numeric drafts before commit', () => {
    editNumber(CAR_PASSENGERS, 0, noopScheduler)
    expect(
      answerDrafts.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions
    ).toEqual([CAR_PASSENGERS])
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual(
      []
    )

    editNumber(CAR_PASSENGERS, 5, noopScheduler)
    expect(
      answerDrafts.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions
    ).toEqual([])

    editNumber(CAR_PASSENGERS, 10, noopScheduler)
    expect(
      answerDrafts.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions
    ).toEqual([CAR_PASSENGERS])

    answerDrafts.commitDraft(CAR_PASSENGERS)
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual([
      CAR_PASSENGERS,
    ])
  })

  it('reports outOfBoundsQuestions on staged numberMosaic drafts per child', () => {
    editMosaicNumber(PHONE, 7, noopScheduler)
    editMosaicNumber(TV, 7, noopScheduler)
    expect(answerDrafts.getQuestion(DEVICES).outOfBoundsQuestions).toEqual([
      PHONE,
    ])

    editMosaicNumber(PHONE, -1, noopScheduler)
    editMosaicNumber(TV, 11, noopScheduler)
    expect(answerDrafts.getQuestion(DEVICES).outOfBoundsQuestions).toEqual([
      PHONE,
      TV,
    ])

    editMosaicNumber(PHONE, 2, noopScheduler)
    editMosaicNumber(TV, 2, noopScheduler)
    expect(answerDrafts.getQuestion(DEVICES).outOfBoundsQuestions).toEqual([])
  })
})
