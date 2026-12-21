import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  AGE,
  CAR_KM,
  CAR_NOTIF,
  CAR_USER,
  HIDDEN_FURNITURE,
  HOT_DRINKS,
  HOUSING_TYPE,
  LIVING_PLACE,
  MEALS,
  PUBLIC_TRANSPORT,
  SURFACE,
  TRAIN,
} from '../../__tests__/questions.ts'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'
import {
  isSelectedQuestion,
  MAJOR_QUESTION_NAMESPACES,
  orderedTestCategories,
} from '../../index.ts'

const TEXTILE_VOLUME = 'divers . textile . volume' satisfies DottedName
const TEXTILE_QUALITY = 'divers . textile . qualité' satisfies DottedName

describe('getQuestions', () => {
  it('matches exact namespaces and `namespace . ` descendants without matching partial prefixes', () => {
    expect(isSelectedQuestion(HOUSING_TYPE, MAJOR_QUESTION_NAMESPACES)).toBe(
      true
    )
    expect(isSelectedQuestion(CAR_KM, MAJOR_QUESTION_NAMESPACES)).toBe(true)
    expect(isSelectedQuestion(HOT_DRINKS, MAJOR_QUESTION_NAMESPACES)).toBe(
      false
    )
    expect(
      isSelectedQuestion('alimentation . petit déjeuner . par jour', [
        'alimentation . petit' as DottedName,
      ])
    ).toBe(false)
  })

  it('scores a mosaic through its parent, never its children', () => {
    const simulator = createTestSimulator()
    const { missingVariables, remainingQuestions } = simulator.getQuestions()
    const children = simulator.getQuestion(MEALS).mosaicChildren

    expect(missingVariables[MEALS]).toBeGreaterThan(0)
    expect(remainingQuestions).toContain(MEALS)
    for (const child of children) {
      expect(child in missingVariables).toBe(false)
      expect(remainingQuestions).not.toContain(child)
    }
  })

  it('asks only selected questions, keeps age last in profil, and excludes hidden questions and notifications', () => {
    const simulator = createTestSimulator()
    const { missingVariables, remainingQuestions, questionsByCategories } =
      simulator.getQuestions()

    expect(
      remainingQuestions.every((question) =>
        isSelectedQuestion(question, MAJOR_QUESTION_NAMESPACES)
      )
    ).toBe(true)
    expect(remainingQuestions.at(-1)).toBe(AGE)
    expect(questionsByCategories.profil).toEqual([AGE])
    expect(questionsByCategories.logement).toContain(LIVING_PLACE)
    expect(missingVariables).toHaveProperty([LIVING_PLACE])
    expect(missingVariables).toHaveProperty([AGE])
    expect(remainingQuestions).not.toContain(HOT_DRINKS)
    expect(remainingQuestions).not.toContain(TRAIN)
    expect(remainingQuestions).not.toContain(HIDDEN_FURNITURE)
    expect(simulator.everyQuestions).not.toContain(CAR_NOTIF)
  })

  it('excludes conditional questions until unlocked and drops non-applicable selected namespaces', () => {
    const simulator = createTestSimulator()
    expect(simulator.getQuestions().missingVariables).not.toHaveProperty([
      CAR_KM,
    ])

    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    expect(simulator.getQuestions().missingVariables).toHaveProperty([CAR_KM])

    simulator.answerQuestion(TEXTILE_VOLUME, {
      kind: 'choices',
      value: 'minimum',
    })
    expect(simulator.getQuestions().remainingQuestions).not.toContain(
      TEXTILE_QUALITY
    )
  })

  it('orders remaining questions by selection namespace order and groups them under questionsByCategories', () => {
    const simulator = createTestSimulator()
    const { remainingQuestions, questionsByCategories } =
      simulator.getQuestions()

    const lastHousing = remainingQuestions.findLastIndex((q) =>
      q.startsWith('logement . ')
    )
    const firstFood = remainingQuestions.findIndex((q) =>
      q.startsWith('alimentation . ')
    )
    const lastFood = remainingQuestions.findLastIndex((q) =>
      q.startsWith('alimentation . ')
    )
    const firstTransport = remainingQuestions.findIndex((q) =>
      q.startsWith('transport . ')
    )
    expect(lastHousing).toBeLessThan(firstFood)
    expect(lastFood).toBeLessThan(firstTransport)
    expect(questionsByCategories.transport).toContain(CAR_USER)
    expect(questionsByCategories.profil).toEqual([AGE])
  })

  it('removes folded and answered questions from remainingQuestions', () => {
    const simulator = createTestSimulator()
    expect(simulator.getQuestions().remainingQuestions).toContain(SURFACE)
    expect(simulator.getQuestions().remainingQuestions).toContain(HOUSING_TYPE)

    simulator.foldQuestions([HOUSING_TYPE])
    expect(simulator.getQuestions().remainingQuestions).not.toContain(
      HOUSING_TYPE
    )

    simulator.answerQuestion(SURFACE, { kind: 'number', value: 45 })
    expect(simulator.getQuestions().remainingQuestions).not.toContain(SURFACE)
    expect(
      simulator.getQuestions().remainingQuestionsByCategories.logement
    ).not.toContain(SURFACE)
  })

  it('drops folded steps that are outside the selection or no longer in the model', () => {
    const simulator = createTestSimulator({
      foldedSteps: [
        CAR_KM,
        HOT_DRINKS,
        'transport . ancienne question' as DottedName,
      ],
    })

    expect(simulator.getQuestions().foldedQuestions).toEqual([CAR_KM])
  })

  it('reuses the cached result across reads and invalidates on each committed write', () => {
    const simulator = createTestSimulator()
    const initial = simulator.getQuestions()

    expect(simulator.getQuestions()).toBe(initial)

    simulator.answerQuestion(SURFACE, { kind: 'number', value: 85 })
    const afterSurface = simulator.getQuestions()
    expect(afterSurface).not.toBe(initial)
    expect(afterSurface.remainingQuestions).not.toContain(SURFACE)

    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    const afterCar = simulator.getQuestions()
    expect(afterCar).not.toBe(afterSurface)
    expect(afterCar.remainingQuestions).toContain(CAR_KM)
  })

  it('invalidates the cache on a fold write and keeps it on a no-op fold', () => {
    const simulator = createTestSimulator()
    const initial = simulator.getQuestions()
    const initialQuestion = simulator.getQuestion(CAR_USER)

    simulator.foldQuestions([CAR_USER])
    const afterFold = simulator.getQuestions()
    expect(afterFold).not.toBe(initial)
    expect(simulator.getQuestion(CAR_USER)).not.toBe(initialQuestion)
    expect(simulator.getQuestion(CAR_USER).isFolded).toBe(true)

    const afterFoldQuestion = simulator.getQuestion(CAR_USER)
    simulator.foldQuestions([CAR_USER])
    expect(simulator.getQuestions()).toBe(afterFold)
    expect(simulator.getQuestion(CAR_USER)).toBe(afterFoldQuestion)
  })

  it('excludes exact question names in selection.exclude without excluding their descendants', () => {
    const lockedMajorSteps = createTestSimulator()
      .getQuestions()
      .remainingQuestions.filter((q) => q !== SURFACE)

    const selection = {
      namespaces: orderedTestCategories,
      exclude: lockedMajorSteps,
    }
    expect(isSelectedQuestion(HOUSING_TYPE, selection)).toBe(false)
    expect(isSelectedQuestion(SURFACE, selection)).toBe(true)
    expect(
      isSelectedQuestion(
        'divers . numérique . appareils . renouvellement téléphone',
        {
          namespaces: orderedTestCategories,
          exclude: ['divers . numérique . appareils'],
        }
      )
    ).toBe(true)

    const simulator = createTestSimulator({
      foldedSteps: [...lockedMajorSteps, HOT_DRINKS],
      questionSelection: selection,
    })
    const {
      foldedQuestions,
      remainingQuestions,
      missingVariables,
      questionsByCategories,
    } = simulator.getQuestions()

    expect(foldedQuestions).toEqual([HOT_DRINKS])
    for (const locked of lockedMajorSteps) {
      expect(remainingQuestions).not.toContain(locked)
      expect(foldedQuestions).not.toContain(locked)
      expect(missingVariables).not.toHaveProperty([locked])
    }
    expect(remainingQuestions).toContain(SURFACE)
    expect(remainingQuestions).toContain(PUBLIC_TRANSPORT)
    expect(questionsByCategories.profil).toEqual([])

    const lastHousing = remainingQuestions.findLastIndex((q) =>
      q.startsWith('logement . ')
    )
    const firstFood = remainingQuestions.findIndex((q) =>
      q.startsWith('alimentation . ')
    )
    const lastFood = remainingQuestions.findLastIndex((q) =>
      q.startsWith('alimentation . ')
    )
    const firstTransport = remainingQuestions.findIndex((q) =>
      q.startsWith('transport . ')
    )
    const lastTransport = remainingQuestions.findLastIndex((q) =>
      q.startsWith('transport . ')
    )
    const firstDivers = remainingQuestions.findIndex((q) =>
      q.startsWith('divers . ')
    )
    expect(lastHousing).toBeLessThan(firstFood)
    expect(lastFood).toBeLessThan(firstTransport)
    expect(lastTransport).toBeLessThan(firstDivers)
  })
})
