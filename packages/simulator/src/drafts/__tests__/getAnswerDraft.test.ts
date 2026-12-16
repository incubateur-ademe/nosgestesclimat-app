import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BUS,
  CAR_KM,
  CAR_PASSENGERS,
  CAR_USER,
  DEVICES,
  HOT_DRINKS,
  HOUSING_TYPE,
  PHONE,
  PUBLIC_TRANSPORT,
  SURFACE,
  TV,
  TWO_WHEELER_USER,
} from '../../__tests__/questions.ts'
import {
  createTestAnswerEditor,
  createTestSimulator,
  getTestAnswerDraftView,
  noopScheduler,
} from '../../__tests__/testSimulator.ts'
import { type AnswerEditor, type Simulator } from '../../index.ts'

const createSchedulerSpy = () => ({
  schedule: vi.fn<(delayMs: number, commit: () => void) => void>(),
  flush: vi.fn<() => void>(),
  cancel: vi.fn<() => void>(),
})

let simulator: Simulator
let answerEditor: AnswerEditor

const editNumber = (question: DottedName, value: number | undefined) => {
  const answer = getTestAnswerDraftView(simulator, answerEditor, question)
  if (answer?.kind !== 'number') {
    throw new Error(`Expected number for ${question}`)
  }
  answer.onChange(value)
}

const editMosaicNumber = (child: DottedName, value: number | undefined) => {
  const answer = getTestAnswerDraftView(simulator, answerEditor, DEVICES)
  if (answer?.kind !== 'numberMosaic') throw new Error('Expected numberMosaic')
  const entry = answer.children.find((item) => item.dottedName === child)
  if (!entry) throw new Error(`Expected ${child} in mosaic children`)
  entry.onChange(value)
}

beforeEach(() => {
  simulator = createTestSimulator()
  answerEditor = createTestAnswerEditor(simulator)
})

describe('getAnswerDraft', () => {
  it('returns undefined for an unknown rule and a non-question rule', () => {
    expect(
      getTestAnswerDraftView(simulator, answerEditor, 'nope' as DottedName)
    ).toBeUndefined()
    expect(
      getTestAnswerDraftView(simulator, answerEditor, 'bilan')
    ).toBeUndefined()
  })

  it('stages a number edit with a 300ms delay when scheduled, and commits it on commit', () => {
    const scheduler = createSchedulerSpy()
    answerEditor = createTestAnswerEditor(simulator, { scheduler })
    editNumber(SURFACE, 85)

    expect(scheduler.schedule).toHaveBeenCalledWith(300, expect.any(Function))
    expect(simulator.situation).toEqual({})
    expect(simulator.foldedSteps).toEqual([])
    expect(
      getTestAnswerDraftView(simulator, answerEditor, SURFACE)
    ).toMatchObject({
      kind: 'number',
      value: 85,
    })

    answerEditor.commit()

    expect(answerEditor.draft).toBeUndefined()
    expect(simulator.situation).toEqual({ [SURFACE]: 85 })
    expect(simulator.foldedSteps).toEqual([SURFACE])
  })

  it('stages numberMosaic child edits with an 800ms delay while onNoneChange schedules with 0ms', () => {
    const scheduler = createSchedulerSpy()
    answerEditor = createTestAnswerEditor(simulator, { scheduler })
    const answer = getTestAnswerDraftView(simulator, answerEditor, DEVICES)
    if (answer?.kind !== 'numberMosaic') {
      throw new Error('Expected numberMosaic')
    }

    answer.children[0].onChange(2)
    expect(scheduler.schedule).toHaveBeenCalledWith(800, expect.any(Function))
    expect(simulator.situation).toEqual({})
    expect(answerEditor.draft).toBeDefined()

    answer.onNoneChange(true)
    expect(scheduler.schedule).toHaveBeenLastCalledWith(0, expect.any(Function))
    expect(answerEditor.draft?.answer).toEqual({
      kind: 'numberMosaic',
      none: true,
      children: {},
    })

    answerEditor.commit()
    expect(answerEditor.draft).toBeUndefined()
    expect(simulator.situation[answer.children[0].dottedName]).toBe(0)
  })

  it('stages non-numeric questions with a 0ms delay when scheduled, and commits them on commit', () => {
    const scheduler = createSchedulerSpy()
    answerEditor = createTestAnswerEditor(simulator, { scheduler })

    const boolAnswer = getTestAnswerDraftView(
      simulator,
      answerEditor,
      TWO_WHEELER_USER
    )
    if (boolAnswer?.kind !== 'boolean') throw new Error('Expected boolean')
    boolAnswer.onChange(true)
    expect(scheduler.schedule).toHaveBeenLastCalledWith(0, expect.any(Function))
    answerEditor.commit()

    const choicesAnswer = getTestAnswerDraftView(
      simulator,
      answerEditor,
      HOUSING_TYPE
    )
    if (choicesAnswer?.kind !== 'choices') {
      throw new Error('Expected choices')
    }
    choicesAnswer.onChange('maison')
    expect(scheduler.schedule).toHaveBeenLastCalledWith(0, expect.any(Function))
    answerEditor.commit()

    const mosaicAnswer = getTestAnswerDraftView(
      simulator,
      answerEditor,
      PUBLIC_TRANSPORT
    )
    if (mosaicAnswer?.kind !== 'selectMosaic') {
      throw new Error('Expected selectMosaic')
    }
    const bus = mosaicAnswer.children.find((child) => child.dottedName === BUS)
    if (!bus) throw new Error(`Expected ${BUS} in mosaic children`)
    bus.onChange(true)
    expect(scheduler.schedule).toHaveBeenLastCalledWith(0, expect.any(Function))
    answerEditor.commit()

    expect(scheduler.schedule).toHaveBeenCalledTimes(3)
    expect(answerEditor.draft).toBeUndefined()
    expect(simulator.situation).toMatchObject({
      [TWO_WHEELER_USER]: 'oui',
      [HOUSING_TYPE]: "'maison'",
      [BUS]: 'oui',
    })
  })

  it('stages suggestions with a 0ms delay when scheduled, and commits them on commit', () => {
    const scheduler = createSchedulerSpy()
    answerEditor = createTestAnswerEditor(simulator, { scheduler })
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })

    answerEditor.applySuggestion(CAR_KM, '2000km / an')

    expect(scheduler.schedule).toHaveBeenCalledWith(0, expect.any(Function))
    expect(simulator.situation[CAR_KM]).toBeUndefined()
    expect(
      getTestAnswerDraftView(simulator, answerEditor, CAR_KM)
    ).toMatchObject({ kind: 'number', value: 2000 })

    answerEditor.commit()

    expect(answerEditor.draft).toBeUndefined()
    expect(simulator.situation[CAR_KM]).toBe(2000)
    expect(simulator.foldedSteps).toContain(CAR_KM)
  })

  it('stages a mosaic suggestion in the draft until it commits', () => {
    const scheduler = createSchedulerSpy()
    answerEditor = createTestAnswerEditor(simulator, { scheduler })

    answerEditor.applySuggestion(HOT_DRINKS, 'un café')

    expect(scheduler.schedule).toHaveBeenCalledWith(0, expect.any(Function))
    const answer = getTestAnswerDraftView(simulator, answerEditor, HOT_DRINKS)
    if (answer?.kind !== 'numberMosaic') {
      throw new Error('Expected numberMosaic')
    }
    expect(answer.children.map((child) => child.value)).toEqual([1, 0, 0, 0])
  })

  it('commits immediately when the scheduler runs its commit synchronously', () => {
    editNumber(SURFACE, 75)

    expect(answerEditor.draft).toBeUndefined()
    expect(simulator.situation).toEqual({ [SURFACE]: 75 })
    expect(simulator.foldedSteps).toEqual([SURFACE])
  })

  it('reports outOfBoundsQuestions on staged numeric drafts before commit', () => {
    answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    editNumber(CAR_PASSENGERS, 0)
    expect(
      getTestAnswerDraftView(simulator, answerEditor, CAR_PASSENGERS)
        ?.outOfBoundsQuestions
    ).toEqual([CAR_PASSENGERS])
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual(
      []
    )

    editNumber(CAR_PASSENGERS, 5)
    expect(
      getTestAnswerDraftView(simulator, answerEditor, CAR_PASSENGERS)
        ?.outOfBoundsQuestions
    ).toEqual([])

    editNumber(CAR_PASSENGERS, 10)
    expect(
      getTestAnswerDraftView(simulator, answerEditor, CAR_PASSENGERS)
        ?.outOfBoundsQuestions
    ).toEqual([CAR_PASSENGERS])

    answerEditor.commit()
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual([
      CAR_PASSENGERS,
    ])
  })

  it('reports outOfBoundsQuestions on staged numberMosaic drafts per child', () => {
    answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    editMosaicNumber(PHONE, 7)
    editMosaicNumber(TV, 7)
    expect(
      getTestAnswerDraftView(simulator, answerEditor, DEVICES)
        ?.outOfBoundsQuestions
    ).toEqual([PHONE])

    editMosaicNumber(PHONE, -1)
    editMosaicNumber(TV, 11)
    expect(
      getTestAnswerDraftView(simulator, answerEditor, DEVICES)
        ?.outOfBoundsQuestions
    ).toEqual([PHONE, TV])

    editMosaicNumber(PHONE, 2)
    editMosaicNumber(TV, 2)
    expect(
      getTestAnswerDraftView(simulator, answerEditor, DEVICES)
        ?.outOfBoundsQuestions
    ).toEqual([])
  })
})
