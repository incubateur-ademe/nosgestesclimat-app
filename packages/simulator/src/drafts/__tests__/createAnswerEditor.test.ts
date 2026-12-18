import { describe, expect, it } from 'vitest'
import { CAR_KM, CAR_USER, SURFACE } from '../../__tests__/questions.ts'
import {
  createTestAnswerEditor,
  createTestSimulator,
  noopScheduler,
  testModel,
} from '../../__tests__/testSimulator.ts'
import {
  createAnswerEditor,
  createSimulator,
  MAJOR_QUESTION_NAMESPACES,
  type AnswerDraft,
  type SimulationState,
} from '../../index.ts'

describe('createAnswerEditor', () => {
  it('binds external draft/setDraft and drops the draft when committed', () => {
    let state: SimulationState = {
      situation: {},
      foldedSteps: [],
    }
    let draft: AnswerDraft | undefined
    const setState = (next: SimulationState) => {
      state = next
    }
    const setDraft = (next: AnswerDraft | undefined) => {
      draft = next
    }

    const sim1 = createSimulator({
      model: testModel,
      state,
      setState,
      questionSelection: MAJOR_QUESTION_NAMESPACES,
    })
    const editor1 = createAnswerEditor({
      simulator: sim1,
      draft,
      setDraft,
      scheduler: noopScheduler,
    })
    editor1.edit(SURFACE, { kind: 'number', value: 85 })

    expect(state.situation).toEqual({})
    expect(draft).toEqual({
      dottedName: SURFACE,
      answer: { kind: 'number', value: 85 },
    })

    const editor2 = createAnswerEditor({
      simulator: sim1,
      draft,
      setDraft,
      scheduler: noopScheduler,
    })
    expect(editor2.draft).toEqual(draft)
    expect(sim1.getQuestion(SURFACE).answer).toEqual({
      kind: 'number',
      value: undefined,
    })

    editor2.commit()

    expect(draft).toBeUndefined()
    expect(state.situation).toEqual({ [SURFACE]: 85 })
    expect(state.foldedSteps).toEqual([SURFACE])
  })

  it('ignores commit when no draft is pending', () => {
    const simulator = createTestSimulator()
    const answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })

    answerEditor.commit()

    expect(simulator.situation).toEqual({})
  })

  it('stages a suggestion as a draft and commits it on commit', () => {
    const simulator = createTestSimulator()
    const answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })

    answerEditor.edit(CAR_KM, { kind: 'number', value: 999 })
    answerEditor.applySuggestion(CAR_KM, '2000km / an')

    expect(answerEditor.draft).toEqual({
      dottedName: CAR_KM,
      answer: { kind: 'number', value: 2000 },
    })
    expect(simulator.situation[CAR_KM]).toBeUndefined()

    answerEditor.commit()
    expect(answerEditor.draft).toBeUndefined()
    expect(simulator.situation[CAR_KM]).toBe(2000)
  })

  it('keeps a staged draft when committing another question', () => {
    const simulator = createTestSimulator()
    const answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    answerEditor.edit(SURFACE, { kind: 'number', value: 85 })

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

    answerEditor.edit(SURFACE, { kind: 'number', value: 85 })

    expect(simulator.getQuestions()).toBe(initial)
    expect(simulator.getQuestion(SURFACE)).toBe(initialQuestion)

    answerEditor.commit()
    expect(simulator.getQuestions()).not.toBe(initial)
    expect(simulator.getQuestion(SURFACE)).not.toBe(initialQuestion)
  })
})
