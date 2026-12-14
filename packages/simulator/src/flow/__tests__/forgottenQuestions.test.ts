import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { type MissingVariables, type TestCategory } from '../../index.ts'
import type { QuestionModel } from '../../simulator/questions/getQuestions.ts'
import { applyForgottenQuestions } from '../forgottenQuestions.ts'
import { getNextStep } from '../step.ts'

const q = (...names: string[]) => names as DottedName[]
const one = (name: string) => name as DottedName

function makeQuestions({
  relevantQuestions,
  remainingQuestions,
  foldedQuestions = [],
  byCategories,
}: {
  relevantQuestions: DottedName[]
  remainingQuestions: DottedName[]
  foldedQuestions?: DottedName[]
  byCategories?: Partial<Record<TestCategory, DottedName[]>>
}): QuestionModel {
  const questionsByCategories: Record<TestCategory, DottedName[]> = {
    logement: byCategories?.logement ?? [],
    alimentation: byCategories?.alimentation ?? [],
    transport: byCategories?.transport ?? [],
    divers: byCategories?.divers ?? [],
    profil: byCategories?.profil ?? [],
  }
  const remainingQuestionsByCategories = Object.fromEntries(
    (
      Object.entries(questionsByCategories) as [TestCategory, DottedName[]][]
    ).map(([category, list]) => [
      category,
      list.filter((question) => remainingQuestions.includes(question)),
    ])
  ) as Record<TestCategory, DottedName[]>

  return {
    missingVariables: {} as MissingVariables,
    foldedQuestions,
    relevantQuestions,
    remainingQuestions,
    questionsByCategories,
    remainingQuestionsByCategories,
  }
}

describe('applyForgottenQuestions', () => {
  it('leaves order unchanged before reaching the last question', () => {
    const base = makeQuestions({
      relevantQuestions: q('a', 'b', 'c', 'd'),
      remainingQuestions: q('b', 'd'),
    })

    const result = applyForgottenQuestions(base, one('c'))

    expect(result.forgottenQuestions).toEqual([])
    expect(result.relevantQuestions).toEqual(q('a', 'b', 'c', 'd'))
    expect(result.remainingQuestions).toEqual(q('b', 'd'))
  })

  it('does not treat questions opened after going back as forgotten', () => {
    const base = makeQuestions({
      relevantQuestions: q('a', 'b', 'c', 'd'),
      remainingQuestions: q('c', 'd'),
    })

    const result = applyForgottenQuestions(base, one('b'))

    expect(result.forgottenQuestions).toEqual([])
    expect(result.relevantQuestions).toEqual(q('a', 'b', 'c', 'd'))
  })

  it('does not detect anything when currentQuestion is null', () => {
    const base = makeQuestions({
      relevantQuestions: q('a', 'b'),
      remainingQuestions: q('a'),
    })

    const result = applyForgottenQuestions(base, null)

    expect(result.forgottenQuestions).toEqual([])
    expect(result.relevantQuestions).toEqual(q('a', 'b'))
  })

  it('moves earlier remaining questions to the end across all lists when on the last question', () => {
    const base = makeQuestions({
      relevantQuestions: q('l1', 'l2', 't1', 'p1'),
      remainingQuestions: q('l1', 'p1'),
      byCategories: {
        logement: q('l1', 'l2'),
        transport: q('t1'),
        profil: q('p1'),
      },
    })

    const result = applyForgottenQuestions(base, one('p1'))

    expect(result.forgottenQuestions).toEqual(q('l1'))
    expect(result.relevantQuestions).toEqual(q('l2', 't1', 'p1', 'l1'))
    expect(result.remainingQuestions).toEqual(q('p1', 'l1'))
    expect(result.questionsByCategories.logement).toEqual(q('l2', 'l1'))
    expect(result.remainingQuestionsByCategories.logement).toEqual(q('l1'))
    expect(getNextStep(result.relevantQuestions, one('p1'))).toEqual({
      kind: 'question',
      question: one('l1'),
    })
  })

  it('keeps forgotten questions trailing across transitions and appends newly opened ones', () => {
    const onLast = applyForgottenQuestions(
      makeQuestions({
        relevantQuestions: q('a', 'b', 'c', 'd'),
        remainingQuestions: q('b'),
      }),
      one('d')
    )
    expect(onLast.forgottenQuestions).toEqual(q('b'))
    expect(onLast.relevantQuestions).toEqual(q('a', 'c', 'd', 'b'))

    const next = getNextStep(onLast.relevantQuestions, one('d'))
    expect(next).toEqual({ kind: 'question', question: one('b') })
    const persistedAfterD = onLast.forgottenQuestions

    const onB = applyForgottenQuestions(
      makeQuestions({
        relevantQuestions: q('a', 'b', 'e', 'c', 'd'),
        remainingQuestions: q('e'),
      }),
      one('b'),
      persistedAfterD
    )
    expect(onB.forgottenQuestions).toEqual(q('b', 'e'))
    expect(onB.relevantQuestions).toEqual(q('a', 'c', 'd', 'b', 'e'))
    expect(getNextStep(onB.relevantQuestions, one('b'))).toEqual({
      kind: 'question',
      question: one('e'),
    })

    const onE = applyForgottenQuestions(
      makeQuestions({
        relevantQuestions: q('a', 'b', 'e', 'c', 'd'),
        remainingQuestions: q('e'),
      }),
      one('e'),
      onB.forgottenQuestions
    )
    expect(onE.relevantQuestions).toEqual(q('a', 'c', 'd', 'b', 'e'))
    expect(getNextStep(onE.relevantQuestions, one('e'))).toEqual({
      kind: 'end',
    })
  })
})
