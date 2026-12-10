import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  getNextStep,
  getPrevStep,
  getStepPosition,
  resolveStep,
  type Step,
} from '../step.ts'

const q = (...names: string[]) => names as DottedName[]
const one = (name: string) => name as DottedName

describe('resolveStep', () => {
  const baseQuestions = {
    foldedQuestions: q('a', 'b'),
    remainingQuestions: q('c', 'd'),
    relevantQuestions: q('a', 'b', 'c', 'd'),
  }

  it.each<{
    name: string
    questions?: typeof baseQuestions
    requested?: DottedName | null
    isDebug?: boolean
    expected: Step
  }>([
    {
      name: 'lands on the first remaining question when no question is requested',
      expected: { kind: 'question', question: one('c') },
    },
    {
      name: 'allows jumping to a folded question',
      requested: one('a'),
      expected: { kind: 'question', question: one('a') },
    },
    {
      name: 'allows requesting the frontier (first remaining question)',
      requested: one('c'),
      expected: { kind: 'question', question: one('c') },
    },
    {
      name: 'allows advancing past a folded question even when an earlier remaining question exists',
      questions: {
        foldedQuestions: q('a', 'c'),
        remainingQuestions: q('b', 'd'),
        relevantQuestions: q('a', 'b', 'c', 'd'),
      },
      requested: one('d'),
      expected: { kind: 'question', question: one('d') },
    },
    {
      name: 'redirects to the frontier when requesting an unfolded question past it',
      requested: one('d'),
      expected: { kind: 'question', question: one('c') },
    },
    {
      name: 'redirects to the frontier when requesting a folded question absent from relevantQuestions',
      questions: {
        foldedQuestions: q('a', 'b', 'hidden'),
        remainingQuestions: q('c', 'd'),
        relevantQuestions: q('a', 'b', 'c', 'd'),
      },
      requested: one('hidden'),
      expected: { kind: 'question', question: one('c') },
    },
    {
      name: 'redirects to the frontier when requesting an unknown question',
      requested: one('unknown'),
      expected: { kind: 'question', question: one('c') },
    },
    {
      name: 'allows any relevant question in debug mode',
      requested: one('d'),
      isDebug: true,
      expected: { kind: 'question', question: one('d') },
    },
    {
      name: 'still rejects unknown questions in debug mode',
      requested: one('unknown'),
      isDebug: true,
      expected: { kind: 'question', question: one('c') },
    },
    {
      name: 'returns end when no remaining questions are left and none is requested',
      questions: {
        foldedQuestions: q('a', 'b'),
        remainingQuestions: [],
        relevantQuestions: q('a', 'b'),
      },
      expected: { kind: 'end' },
    },
    {
      name: 'still allows visiting a folded question when no remaining questions are left',
      questions: {
        foldedQuestions: q('a', 'b'),
        remainingQuestions: [],
        relevantQuestions: q('a', 'b'),
      },
      requested: one('a'),
      expected: { kind: 'question', question: one('a') },
    },
  ])('$name', ({ questions = baseQuestions, requested, isDebug, expected }) => {
    expect(resolveStep(questions, requested, { isDebug })).toEqual(expected)
  })
})

describe('getNextStep', () => {
  const list = q('a', 'b', 'c')

  it.each<{
    name: string
    questions?: DottedName[]
    current: DottedName | null
    expected: Step
  }>([
    {
      name: 'moves from the first question to the second',
      current: one('a'),
      expected: { kind: 'question', question: one('b') },
    },
    {
      name: 'moves from a middle question to the last',
      current: one('b'),
      expected: { kind: 'question', question: one('c') },
    },
    {
      name: 'returns end from the last question',
      current: one('c'),
      expected: { kind: 'end' },
    },
    {
      name: 'returns end when currentQuestion is null',
      current: null,
      expected: { kind: 'end' },
    },
    {
      name: 'returns end when currentQuestion is not in the list',
      current: one('unknown'),
      expected: { kind: 'end' },
    },
    {
      name: 'returns end when the list is empty',
      questions: [],
      current: one('a'),
      expected: { kind: 'end' },
    },
  ])('$name', ({ questions = list, current, expected }) => {
    expect(getNextStep(questions, current)).toEqual(expected)
  })
})

describe('getPrevStep', () => {
  const list = q('a', 'b', 'c')

  it.each<{
    name: string
    questions?: DottedName[]
    current: DottedName | null
    expected: Step | null
  }>([
    {
      name: 'returns null at the first question',
      current: one('a'),
      expected: null,
    },
    {
      name: 'moves back from a middle question',
      current: one('b'),
      expected: { kind: 'question', question: one('a') },
    },
    {
      name: 'moves back from the last question',
      current: one('c'),
      expected: { kind: 'question', question: one('b') },
    },
    {
      name: 'returns null when currentQuestion is null',
      current: null,
      expected: null,
    },
    {
      name: 'returns null when currentQuestion is not in the list',
      current: one('unknown'),
      expected: null,
    },
  ])('$name', ({ questions = list, current, expected }) => {
    expect(getPrevStep(questions, current)).toEqual(expected)
  })
})

describe('getStepPosition', () => {
  it('returns the 0-based index and total question count', () => {
    expect(getStepPosition(q('a', 'b', 'c'), one('b'))).toEqual({
      currentIndex: 1,
      totalQuestions: 3,
    })
  })

  it('returns -1 when currentQuestion is null or absent', () => {
    expect(getStepPosition(q('a', 'b'), null)).toEqual({
      currentIndex: -1,
      totalQuestions: 2,
    })
    expect(getStepPosition(q('a', 'b'), one('z'))).toEqual({
      currentIndex: -1,
      totalQuestions: 2,
    })
  })
})
