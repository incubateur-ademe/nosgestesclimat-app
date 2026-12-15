import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  createTestAnswerEditor,
  createTestSimulator,
  getTestAnswerDraftView,
  testModel,
} from '../../__tests__/testSimulator.ts'
import {
  createAnswerEditor,
  createSimulator,
  type AnswerDraft,
  type CommitScheduler,
  type SimulationState,
} from '../../index.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName

const noopScheduler: CommitScheduler = {
  schedule() {},
  flush() {},
  cancel() {},
}

describe('createAnswerEditor', () => {
  it('binds external draft/setDraft and drops the draft when committed', () => {
    let state: SimulationState = {
      situation: {},
      foldedSteps: [],
      status: 'not_started',
    }
    let draft: AnswerDraft | undefined
    const setState = (next: SimulationState) => {
      state = next
    }
    const setDraft = (next: AnswerDraft | undefined) => {
      draft = next
    }

    const sim1 = createSimulator({ model: testModel, state, setState })
    const drafts1 = createAnswerEditor({
      simulator: sim1,
      draft,
      setDraft,
      scheduler: noopScheduler,
    })
    const surface = getTestAnswerDraftView(sim1, drafts1, SURFACE)
    if (surface?.kind !== 'number') throw new Error('Expected number')
    surface.onChange(85)

    expect(state.situation).toEqual({})
    expect(draft).toEqual({
      dottedName: SURFACE,
      answer: { kind: 'number', value: 85 },
    })

    const drafts2 = createAnswerEditor({
      simulator: sim1,
      draft,
      setDraft,
      scheduler: noopScheduler,
    })
    expect(getTestAnswerDraftView(sim1, drafts2, SURFACE)).toMatchObject({
      kind: 'number',
      value: 85,
    })
    expect(sim1.getQuestion(SURFACE).answer).toEqual({
      kind: 'number',
      value: undefined,
    })

    drafts2.commit()

    expect(draft).toBeUndefined()
    expect(state.situation).toEqual({ [SURFACE]: 85 })
    expect(state.foldedSteps).toEqual([SURFACE])
  })

  it('ignores commit when no draft is pending (e.g. cleared by a suggestion)', () => {
    const simulator = createTestSimulator()
    const answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })

    const stage = (value: number) => {
      const answer = getTestAnswerDraftView(simulator, answerEditor, CAR_KM)
      if (answer?.kind !== 'number') throw new Error('Expected number')
      answer.onChange(value)
    }

    stage(999)
    answerEditor.applySuggestion(CAR_KM, '2000km / an')

    expect(answerEditor.draft).toBeUndefined()
    expect(simulator.getQuestion(CAR_KM).answer).toEqual({
      kind: 'number',
      value: 2000,
    })

    answerEditor.commit()
    expect(simulator.situation[CAR_KM]).toBe(2000)
  })

  it('keeps a staged draft when committing another question', () => {
    const simulator = createTestSimulator()
    const answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    const surface = getTestAnswerDraftView(simulator, answerEditor, SURFACE)
    if (surface?.kind !== 'number') throw new Error('Expected number')
    surface.onChange(85)

    simulator.foldQuestions([SURFACE])
    answerEditor.writeAnswer(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })

    expect(answerEditor.draft).toEqual({
      dottedName: SURFACE,
      answer: { kind: 'number', value: 85 },
    })

    answerEditor.commit()
    expect(simulator.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [SURFACE]: 85,
    })
  })

  it('does not invalidate simulator caches while staging a draft', () => {
    const simulator = createTestSimulator()
    const answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    const initial = simulator.getQuestions()
    const initialQuestion = simulator.getQuestion(SURFACE)

    const surface = getTestAnswerDraftView(simulator, answerEditor, SURFACE)
    if (surface?.kind !== 'number') throw new Error('Expected number')
    surface.onChange(85)

    expect(simulator.getQuestions()).toBe(initial)
    expect(simulator.getQuestion(SURFACE)).toBe(initialQuestion)

    answerEditor.commit()
    expect(simulator.getQuestions()).not.toBe(initial)
    expect(simulator.getQuestion(SURFACE)).not.toBe(initialQuestion)
  })
})
