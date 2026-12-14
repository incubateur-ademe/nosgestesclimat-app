import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  createTestSimulator,
  testModel,
} from '../../__tests__/testSimulator.ts'
import {
  createAnswerDrafts,
  createSimulator,
  type AnswerDraftMap,
  type CommitScheduler,
  type SimulationState,
} from '../../index.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName

const noopScheduler: CommitScheduler = { schedule() {}, cancel() {} }

describe('createAnswerDrafts', () => {
  it('binds external drafts/setDrafts and drops a draft when committed', () => {
    let state: SimulationState = {
      situation: {},
      foldedSteps: [],
      status: 'not_started',
    }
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
    if (surface.answer?.kind !== 'number') throw new Error('Expected number')
    surface.answer.onChange(85)

    expect(state.situation).toEqual({})
    expect(draftMap).toEqual({ [SURFACE]: { kind: 'number', value: 85 } })

    const drafts2 = createAnswerDrafts({
      simulator: sim1,
      drafts: draftMap,
      setDrafts,
    })
    expect(drafts2.getQuestion(SURFACE)).toMatchObject({
      kind: 'number',
      answer: { kind: 'number', value: 85 },
    })
    expect(sim1.getQuestion(SURFACE).answer).toEqual({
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
    if (surface.answer?.kind !== 'number') throw new Error('Expected number')
    surface.answer.onChange(50)
    expect(simulator.situation).toEqual({})
    expect(answerDrafts.getQuestion(SURFACE)).toMatchObject({
      kind: 'number',
      answer: { kind: 'number', value: 50 },
    })

    answerDrafts.commitDraft(SURFACE)
    expect(answerDrafts.drafts).toEqual({})
    expect(simulator.situation).toEqual({ [SURFACE]: 50 })
    expect(simulator.foldedSteps).toEqual([SURFACE])
  })

  it('ignores commitDraft when no draft is pending (e.g. cleared by a suggestion or clearAnswer)', () => {
    const simulator = createTestSimulator()
    const answerDrafts = createAnswerDrafts({ simulator })
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })

    const stage = (value: number) => {
      const view = answerDrafts.getQuestion(CAR_KM, noopScheduler)
      if (view.answer?.kind !== 'number') throw new Error('Expected number')
      view.answer.onChange(value)
    }

    stage(999)
    answerDrafts.applySuggestion(CAR_KM, '2000km / an')

    expect(answerDrafts.drafts[CAR_KM]).toBeUndefined()
    expect(simulator.getQuestion(CAR_KM).answer).toEqual({
      kind: 'number',
      value: 2000,
    })

    answerDrafts.commitDraft(CAR_KM)
    expect(simulator.situation[CAR_KM]).toBe(2000)

    stage(500)
    answerDrafts.clearAnswer(CAR_KM)
    expect(answerDrafts.drafts[CAR_KM]).toBeUndefined()
    answerDrafts.commitDraft(CAR_KM)
    expect(simulator.situation[CAR_KM]).toBeUndefined()
  })

  it('keeps drafts on other questions when answering or folding another question', () => {
    const simulator = createTestSimulator()
    const answerDrafts = createAnswerDrafts({ simulator })
    const surface = answerDrafts.getQuestion(SURFACE, noopScheduler)
    if (surface.answer?.kind !== 'number') throw new Error('Expected number')
    surface.answer.onChange(85)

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

  it('does not invalidate simulator.getQuestions cache while staging a draft', () => {
    const simulator = createTestSimulator()
    const answerDrafts = createAnswerDrafts({ simulator })
    const initial = simulator.getQuestions()

    const surface = answerDrafts.getQuestion(SURFACE, noopScheduler)
    if (surface.answer?.kind !== 'number') throw new Error('Expected number')
    surface.answer.onChange(85)

    expect(simulator.getQuestions()).toBe(initial)

    answerDrafts.commitDraft(SURFACE)
    expect(simulator.getQuestions()).not.toBe(initial)
  })
})
