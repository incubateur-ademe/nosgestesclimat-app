import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createTestAnswerDrafts,
  createTestSimulator,
} from '../../__tests__/testSimulator.ts'
import {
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

const noopScheduler: CommitScheduler = {
  schedule() {},
  flush() {},
  cancel() {},
}

const createSchedulerSpy = () => ({
  schedule:
    vi.fn<(name: DottedName, delayMs: number, commit: () => void) => void>(),
  flush: vi.fn<(name: DottedName) => void>(),
  cancel: vi.fn<(name: DottedName) => void>(),
})

let simulator: Simulator
let answerDrafts: AnswerDrafts

const editNumber = (question: DottedName, value: number | undefined) => {
  const answer = answerDrafts.getAnswerDraft(question)
  if (answer?.kind !== 'number') {
    throw new Error(`Expected number for ${question}`)
  }
  answer.onChange(value)
}

const editMosaicNumber = (child: DottedName, value: number | undefined) => {
  const answer = answerDrafts.getAnswerDraft(DEVICES)
  if (answer?.kind !== 'numberMosaic') throw new Error('Expected numberMosaic')
  const entry = answer.children.find((item) => item.dottedName === child)
  if (!entry) throw new Error(`Expected ${child} in mosaic children`)
  entry.onChange(value)
}

beforeEach(() => {
  simulator = createTestSimulator()
  answerDrafts = createTestAnswerDrafts(simulator)
})

describe('getAnswerDraft', () => {
  it('returns undefined for an unknown rule and a non-question rule', () => {
    expect(answerDrafts.getAnswerDraft('nope' as DottedName)).toBeUndefined()
    expect(answerDrafts.getAnswerDraft('bilan')).toBeUndefined()
  })

  it('stages a number edit with a 300ms delay when scheduled, and commits it on commitDraft', () => {
    const scheduler = createSchedulerSpy()
    answerDrafts = createTestAnswerDrafts(simulator, { scheduler })
    editNumber(SURFACE, 85)

    expect(scheduler.schedule).toHaveBeenCalledWith(
      SURFACE,
      300,
      expect.any(Function)
    )
    expect(simulator.situation).toEqual({})
    expect(simulator.foldedSteps).toEqual([])
    expect(answerDrafts.getAnswerDraft(SURFACE)).toMatchObject({
      kind: 'number',
      value: 85,
    })

    answerDrafts.commitDraft(SURFACE)

    expect(answerDrafts.drafts).toEqual({})
    expect(simulator.situation).toEqual({ [SURFACE]: 85 })
    expect(simulator.foldedSteps).toEqual([SURFACE])
  })

  it('stages numberMosaic child edits with an 800ms delay while onNoneChange schedules with 0ms', () => {
    const scheduler = createSchedulerSpy()
    answerDrafts = createTestAnswerDrafts(simulator, { scheduler })
    const answer = answerDrafts.getAnswerDraft(DEVICES)
    if (answer?.kind !== 'numberMosaic') {
      throw new Error('Expected numberMosaic')
    }

    answer.children[0].onChange(2)
    expect(scheduler.schedule).toHaveBeenCalledWith(
      DEVICES,
      800,
      expect.any(Function)
    )
    expect(simulator.situation).toEqual({})
    expect(answerDrafts.drafts[DEVICES]).toBeDefined()

    answer.onNoneChange(true)
    expect(scheduler.schedule).toHaveBeenLastCalledWith(
      DEVICES,
      0,
      expect.any(Function)
    )
    expect(answerDrafts.drafts[DEVICES]).toEqual({
      kind: 'numberMosaic',
      none: true,
      children: {},
    })

    answerDrafts.commitDraft(DEVICES)
    expect(answerDrafts.drafts[DEVICES]).toBeUndefined()
    expect(simulator.situation[answer.children[0].dottedName]).toBe(0)
  })

  it('stages non-numeric questions with a 0ms delay when scheduled, and commits them on commitDraft', () => {
    const scheduler = createSchedulerSpy()
    answerDrafts = createTestAnswerDrafts(simulator, { scheduler })

    const boolAnswer = answerDrafts.getAnswerDraft(TWO_WHEELER_USER)
    if (boolAnswer?.kind !== 'boolean') throw new Error('Expected boolean')
    boolAnswer.onChange(true)

    const choicesAnswer = answerDrafts.getAnswerDraft(HOUSING_TYPE)
    if (choicesAnswer?.kind !== 'choices') {
      throw new Error('Expected choices')
    }
    choicesAnswer.onChange('maison')

    const mosaicAnswer = answerDrafts.getAnswerDraft(PUBLIC_TRANSPORT)
    if (mosaicAnswer?.kind !== 'selectMosaic') {
      throw new Error('Expected selectMosaic')
    }
    const bus = mosaicAnswer.children.find((child) => child.dottedName === BUS)
    if (!bus) throw new Error(`Expected ${BUS} in mosaic children`)
    bus.onChange(true)

    expect(scheduler.schedule).toHaveBeenCalledTimes(3)
    expect(scheduler.schedule).toHaveBeenNthCalledWith(
      1,
      TWO_WHEELER_USER,
      0,
      expect.any(Function)
    )
    expect(scheduler.schedule).toHaveBeenNthCalledWith(
      2,
      HOUSING_TYPE,
      0,
      expect.any(Function)
    )
    expect(scheduler.schedule).toHaveBeenNthCalledWith(
      3,
      PUBLIC_TRANSPORT,
      0,
      expect.any(Function)
    )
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

  it('reports outOfBoundsQuestions on staged numeric drafts before commit', () => {
    answerDrafts = createTestAnswerDrafts(simulator, {
      scheduler: noopScheduler,
    })
    editNumber(CAR_PASSENGERS, 0)
    expect(
      answerDrafts.getAnswerDraft(CAR_PASSENGERS)?.outOfBoundsQuestions
    ).toEqual([CAR_PASSENGERS])
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual(
      []
    )

    editNumber(CAR_PASSENGERS, 5)
    expect(
      answerDrafts.getAnswerDraft(CAR_PASSENGERS)?.outOfBoundsQuestions
    ).toEqual([])

    editNumber(CAR_PASSENGERS, 10)
    expect(
      answerDrafts.getAnswerDraft(CAR_PASSENGERS)?.outOfBoundsQuestions
    ).toEqual([CAR_PASSENGERS])

    answerDrafts.commitDraft(CAR_PASSENGERS)
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual([
      CAR_PASSENGERS,
    ])
  })

  it('reports outOfBoundsQuestions on staged numberMosaic drafts per child', () => {
    answerDrafts = createTestAnswerDrafts(simulator, {
      scheduler: noopScheduler,
    })
    editMosaicNumber(PHONE, 7)
    editMosaicNumber(TV, 7)
    expect(answerDrafts.getAnswerDraft(DEVICES)?.outOfBoundsQuestions).toEqual([
      PHONE,
    ])

    editMosaicNumber(PHONE, -1)
    editMosaicNumber(TV, 11)
    expect(answerDrafts.getAnswerDraft(DEVICES)?.outOfBoundsQuestions).toEqual([
      PHONE,
      TV,
    ])

    editMosaicNumber(PHONE, 2)
    editMosaicNumber(TV, 2)
    expect(answerDrafts.getAnswerDraft(DEVICES)?.outOfBoundsQuestions).toEqual(
      []
    )
  })
})
