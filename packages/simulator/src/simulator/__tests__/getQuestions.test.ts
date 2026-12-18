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
  SURFACE,
  TRAIN,
} from '../../__tests__/questions.ts'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'
import { isSelectedQuestion, MAJOR_QUESTION_ROOTS } from '../../index.ts'

const TEXTILE_VOLUME = 'divers . textile . volume' satisfies DottedName
const TEXTILE_QUALITY = 'divers . textile . qualité' satisfies DottedName

describe('getQuestions', () => {
  it('matches exact roots and `root . ` descendants without matching partial prefixes', () => {
    expect(isSelectedQuestion(HOUSING_TYPE, MAJOR_QUESTION_ROOTS)).toBe(true)
    expect(isSelectedQuestion(CAR_KM, MAJOR_QUESTION_ROOTS)).toBe(true)
    expect(isSelectedQuestion(HOT_DRINKS, MAJOR_QUESTION_ROOTS)).toBe(false)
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

  it('asks only selected questions, keeps profile questions last, and excludes hidden questions and notifications', () => {
    const simulator = createTestSimulator()
    const { missingVariables, remainingQuestions, questionsByCategories } =
      simulator.getQuestions()

    expect(
      remainingQuestions.every((question) =>
        isSelectedQuestion(question, MAJOR_QUESTION_ROOTS)
      )
    ).toBe(true)
    expect(remainingQuestions.slice(-2)).toEqual([LIVING_PLACE, AGE])
    expect(questionsByCategories.profil).toEqual([LIVING_PLACE, AGE])
    expect(questionsByCategories.logement).not.toContain(LIVING_PLACE)
    expect(missingVariables).toHaveProperty([LIVING_PLACE])
    expect(missingVariables).toHaveProperty([AGE])
    expect(remainingQuestions).not.toContain(HOT_DRINKS)
    expect(remainingQuestions).not.toContain(TRAIN)
    expect(remainingQuestions).not.toContain(HIDDEN_FURNITURE)
    expect(simulator.everyQuestions).not.toContain(CAR_NOTIF)
  })

  it('excludes conditional questions until unlocked and drops non-applicable selected roots', () => {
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

  it('orders remaining questions by selection root order and groups them under questionsByCategories', () => {
    const simulator = createTestSimulator()
    const { remainingQuestions, questionsByCategories } =
      simulator.getQuestions()

    const lastHousing = remainingQuestions.findLastIndex(
      (q) => q.startsWith('logement . ') && q !== LIVING_PLACE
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
    expect(questionsByCategories.profil).toEqual([LIVING_PLACE, AGE])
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
})
