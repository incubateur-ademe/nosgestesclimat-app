import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { getExtendedFoldedSteps } from '../getExtendedFoldedSteps.ts'
import {
  getMissingVariables,
  getQuestionsByCategories,
  getRelevantAnsweredQuestions,
  getRemainingQuestions,
} from '../getQuestions.ts'
import { getRules } from '../getRules.ts'
import { MUST_ASK_QUESTIONS, MUST_NOT_ASK_QUESTIONS } from '../questions.ts'
import type { SafeEvaluate } from '../types.ts'
import { engine } from './engine.ts'

const safeEvaluate = ((expr: never) => engine.evaluate(expr)) as SafeEvaluate
const { everyQuestions, everyMosaicChildrenWithParent } = getRules({
  engine,
  root: 'bilan',
})
const everyMosaicChild = Object.values(everyMosaicChildrenWithParent).flat()
const categories = [
  'transport',
  'alimentation',
  'logement',
  'divers',
  'services sociétaux',
] as DottedName[]

const HOT_DRINKS = 'alimentation . boisson . chaude' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const HOUSING_TYPE = 'logement . type' satisfies DottedName

const missingVariables = getMissingVariables({
  root: 'bilan',
  safeEvaluate,
  everyQuestions,
  everyMosaicChildrenWithParent,
})

describe('getMissingVariables', () => {
  it('scores a mosaic through its parent, never its children', () => {
    expect(missingVariables[HOT_DRINKS]).toBeGreaterThan(0)
    expect(
      everyMosaicChild.filter((child) => child in missingVariables)
    ).toEqual([])
  })

  it('always asks the questions that must be asked', () => {
    for (const question of MUST_ASK_QUESTIONS) {
      expect(missingVariables).toHaveProperty([question])
    }
  })

  it('puts priority questions first', () => {
    expect(missingVariables[HOUSING_TYPE]).toBeGreaterThan(100000)
  })
})

describe('getRemainingQuestions', () => {
  const remaining = (foldedSteps: DottedName[]) =>
    getRemainingQuestions({
      everyQuestions,
      everyMosaicChildrenWithParent,
      foldedSteps,
      missingVariables,
      categories,
      subcategories: [],
    })

  it('leaves out mosaic children and questions never to ask', () => {
    const questions = remaining([])
    expect(questions).toContain(HOT_DRINKS)
    expect(questions.filter((q) => everyMosaicChild.includes(q))).toEqual([])
    expect(questions.filter((q) => MUST_NOT_ASK_QUESTIONS.has(q))).toEqual([])
  })

  it('leaves out folded questions', () => {
    expect(remaining([])).toContain(HOUSING_TYPE)
    expect(remaining([HOUSING_TYPE])).not.toContain(HOUSING_TYPE)
  })

  it('sorts by category', () => {
    const questions = remaining([])
    const lastTransport = questions.findLastIndex((q) =>
      q.startsWith('transport . ')
    )
    const firstFood = questions.findIndex((q) =>
      q.startsWith('alimentation . ')
    )
    expect(lastTransport).toBeLessThan(firstFood)
  })
})

describe('getRelevantAnsweredQuestions', () => {
  it('drops folded steps that are no longer questions', () => {
    expect(
      getRelevantAnsweredQuestions({
        foldedSteps: [CAR_KM, 'transport . ancienne question' as DottedName],
        everyQuestions,
      })
    ).toEqual([CAR_KM])
  })
})

describe('getQuestionsByCategories', () => {
  it('groups questions under their category', () => {
    expect(
      getQuestionsByCategories({
        categories: ['transport', 'alimentation'] as DottedName[],
        sortedRelevantQuestions: [CAR_KM, HOT_DRINKS],
      })
    ).toEqual({ transport: [CAR_KM], alimentation: [HOT_DRINKS] })
  })
})

describe('getExtendedFoldedSteps', () => {
  it('replaces a folded mosaic with its children', () => {
    expect(
      getExtendedFoldedSteps({
        foldedSteps: [CAR_KM, HOT_DRINKS],
        everyMosaicChildrenWithParent,
      })
    ).toEqual([CAR_KM, ...everyMosaicChildrenWithParent[HOT_DRINKS]])
  })
})
