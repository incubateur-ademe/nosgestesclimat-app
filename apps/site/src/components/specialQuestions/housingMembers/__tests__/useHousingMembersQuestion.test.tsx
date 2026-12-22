import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSpecialQuestionStorageKey } from '../../shared/specialQuestionStorage'
import { useHousingMembersQuestion } from '../housingMembersQuestion/useHousingMembersQuestion'

const SIMULATION_ID = 'simulation-id'
const QUESTION = 'logement . habitants' as DottedName
const STORAGE_KEY = getSpecialQuestionStorageKey(SIMULATION_ID, QUESTION)

const { answerEditorMock, simulatorState, questionState } = vi.hoisted(() => ({
  answerEditorMock: {
    edit: vi.fn(),
    writeAnswer: vi.fn(),
  },
  simulatorState: {
    unfoldQuestions: vi.fn(),
  },
  questionState: {
    current: undefined as { kind: 'number'; value: number } | undefined,
  },
}))

vi.mock('@/providers/SimulationMetaProvider', () => ({
  useOptionalSimulationMeta: () => ({ id: SIMULATION_ID }),
}))

vi.mock('@/providers/form/FormFlowProvider', () => ({
  useAnswerEditor: () => answerEditorMock,
}))

vi.mock('@/providers/simulator/SimulatorProvider', () => ({
  useSimulator: () => simulatorState,
}))

vi.mock('@/hooks/simulation/useQuestion', () => ({
  default: () => ({ answer: questionState.current }),
}))

describe('useHousingMembersQuestion', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.clearAllMocks()
    questionState.current = undefined
  })

  it('starts with the respondent and no publicodes write on mount', () => {
    const { result } = renderHook(() => useHousingMembersQuestion(QUESTION))

    expect(result.current.state).toEqual({
      otherFullTimeMembers: 0,
      partTimeMembers: [],
    })
    expect(result.current.summary).toMatchObject({
      status: 'valid',
      totalLabel: '1',
      personalShareLabel: '100 %',
    })
    expect(answerEditorMock.edit).not.toHaveBeenCalled()
    expect(answerEditorMock.writeAnswer).not.toHaveBeenCalled()
    expect(simulatorState.unfoldQuestions).not.toHaveBeenCalled()
  })

  it('persists changes immediately and stages the latest complete total', () => {
    const { result } = renderHook(() => useHousingMembersQuestion(QUESTION))

    act(() => result.current.changeOtherMembers(2))

    expect(result.current.state.otherFullTimeMembers).toBe(2)
    expect(result.current.summary.totalLabel).toBe('3')
    expect(result.current.summary.personalShareLabel).toBe('33 %')
    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBe(
      JSON.stringify({
        otherFullTimeMembers: 2,
        partTimeMembers: [],
      })
    )
    expect(answerEditorMock.edit).toHaveBeenCalledWith(QUESTION, {
      kind: 'number',
      value: 3,
    })
  })

  it('blocks incomplete rows and clears the scalar without folding', () => {
    const { result } = renderHook(() => useHousingMembersQuestion(QUESTION))

    act(() => result.current.changePartTimeMembers([{ id: 'member-0' }]))

    expect(result.current.summary.status).toBe('incomplete')
    expect(answerEditorMock.writeAnswer).toHaveBeenCalledWith(
      QUESTION,
      { kind: 'number', value: undefined },
      { fold: false }
    )
    expect(simulatorState.unfoldQuestions).toHaveBeenCalledWith([QUESTION])
    expect(answerEditorMock.edit).not.toHaveBeenCalled()
  })

  it('stages the weighted total once the frequency is selected', () => {
    const { result } = renderHook(() => useHousingMembersQuestion(QUESTION))

    act(() =>
      result.current.changePartTimeMembers([
        { id: 'member-0', frequency: 'half' },
      ])
    )

    expect(result.current.summary).toMatchObject({
      status: 'valid',
      totalLabel: '1,5',
      personalShareLabel: '67 %',
    })
    expect(answerEditorMock.edit).toHaveBeenCalledWith(QUESTION, {
      kind: 'number',
      value: 1.5,
    })
  })

  it('synchronizes a complete stored breakdown on mount when it differs', () => {
    safeLocalStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        otherFullTimeMembers: 2,
        partTimeMembers: [{ id: 'member-0', frequency: 'half' }],
      })
    )
    questionState.current = { kind: 'number', value: 1 }

    const { result } = renderHook(() => useHousingMembersQuestion(QUESTION))

    expect(result.current.summary.totalLabel).toBe('3,5')
    expect(answerEditorMock.edit).toHaveBeenCalledWith(QUESTION, {
      kind: 'number',
      value: 3.5,
    })
  })

  it('clears and unfolds an incomplete stored breakdown on mount', () => {
    safeLocalStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        otherFullTimeMembers: 0,
        partTimeMembers: [{ id: 'member-0' }],
      })
    )

    renderHook(() => useHousingMembersQuestion(QUESTION))

    expect(answerEditorMock.writeAnswer).toHaveBeenCalledWith(
      QUESTION,
      { kind: 'number', value: undefined },
      { fold: false }
    )
    expect(simulatorState.unfoldQuestions).toHaveBeenCalledWith([QUESTION])
  })

  it('keeps a fractional legacy scalar untouched until the first edit', () => {
    questionState.current = { kind: 'number', value: 2.5 }
    const { result } = renderHook(() => useHousingMembersQuestion(QUESTION))

    expect(result.current.state.inheritedTotal).toBe(2.5)
    expect(result.current.summary).toMatchObject({
      status: 'inherited',
      totalLabel: '2,5',
      personalShareLabel: '40 %',
    })
    expect(answerEditorMock.edit).not.toHaveBeenCalled()

    act(() => result.current.changeOtherMembers(1))

    expect(result.current.state.inheritedTotal).toBeUndefined()
    expect(result.current.summary.totalLabel).toBe('2')
    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBe(
      JSON.stringify({
        otherFullTimeMembers: 1,
        partTimeMembers: [],
      })
    )
    expect(answerEditorMock.edit).toHaveBeenCalledWith(QUESTION, {
      kind: 'number',
      value: 2,
    })
  })

  it('restores an integer legacy scalar without rewriting it on mount', () => {
    questionState.current = { kind: 'number', value: 2 }
    const { result } = renderHook(() => useHousingMembersQuestion(QUESTION))

    expect(result.current.state.otherFullTimeMembers).toBe(1)
    expect(answerEditorMock.edit).not.toHaveBeenCalled()
  })

  it('opens the panel initially only when part-time members are restored', () => {
    safeLocalStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        otherFullTimeMembers: 0,
        partTimeMembers: [{ id: 'member-0', frequency: 'half' }],
      })
    )
    const first = renderHook(() => useHousingMembersQuestion(QUESTION))
    expect(first.result.current.isPanelOpen).toBe(true)

    window.localStorage.clear()
    const second = renderHook(() => useHousingMembersQuestion(QUESTION))
    expect(second.result.current.isPanelOpen).toBe(false)
    act(() => second.result.current.togglePanel())
    expect(second.result.current.isPanelOpen).toBe(true)
  })

  it('enforces capacity and exposes disabled frequencies', () => {
    const { result } = renderHook(() => useHousingMembersQuestion(QUESTION))

    act(() => result.current.changeOtherMembers(29))
    expect(result.current.canAddPartTimeMember).toBe(false)
    expect(result.current.otherMembersMax).toBe(29)

    act(() => result.current.changeOtherMembers(28))
    expect(result.current.canAddPartTimeMember).toBe(true)

    act(() =>
      result.current.changePartTimeMembers(
        Array.from({ length: 9 }, (_, index) => ({ id: `member-${index}` }))
      )
    )
    expect(result.current.getDisabledFrequencies({ id: 'member-0' })).toEqual([
      'threeQuarters',
      'half',
      'quarter',
    ])
  })

  it('clears storage, draft and scalar before skipping', () => {
    const { result } = renderHook(() => useHousingMembersQuestion(QUESTION))
    act(() => result.current.changeOtherMembers(1))

    act(() => result.current.clearQuestion())

    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(answerEditorMock.writeAnswer).toHaveBeenLastCalledWith(
      QUESTION,
      { kind: 'number', value: undefined },
      { fold: false }
    )
    expect(simulatorState.unfoldQuestions).toHaveBeenCalledWith([QUESTION])
  })
})
