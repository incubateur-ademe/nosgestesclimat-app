import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'

const HOT_DRINKS = 'alimentation . boisson . chaude' satisfies DottedName
const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const HOUSING_TYPE = 'logement . type' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const AGE = 'profil . âge' satisfies DottedName
const LIVING_PLACE = 'logement . lieu de vie' satisfies DottedName
const HIDDEN_FURNITURE = 'divers . ameublement . meubles' satisfies DottedName
const CAR_NOTIF = 'transport . voiture . notif carburant' satisfies DottedName

describe('getQuestions', () => {
  it('scores a mosaic through its parent, never its children', () => {
    const simulator = createTestSimulator()
    const { missingVariables, remainingQuestions } = simulator.getQuestions()
    const children = simulator.getQuestion(HOT_DRINKS).mosaicChildren

    expect(missingVariables[HOT_DRINKS]).toBeGreaterThan(0)
    expect(remainingQuestions).toContain(HOT_DRINKS)
    for (const child of children) {
      expect(child in missingVariables).toBe(false)
      expect(remainingQuestions).not.toContain(child)
    }
  })

  it('includes must-ask questions and excludes hidden questions and notifications', () => {
    const simulator = createTestSimulator()
    const { missingVariables, remainingQuestions } = simulator.getQuestions()

    expect(missingVariables).toHaveProperty([LIVING_PLACE])
    expect(missingVariables).toHaveProperty([AGE])
    expect(remainingQuestions).not.toContain(HIDDEN_FURNITURE)
    expect(simulator.everyQuestions).not.toContain(CAR_NOTIF)
  })

  it('gives priority questions a high score and excludes conditional questions until unlocked', () => {
    const simulator = createTestSimulator()
    const { missingVariables } = simulator.getQuestions()

    expect(missingVariables[HOUSING_TYPE]).toBeGreaterThan(100_000)
    expect(missingVariables).not.toHaveProperty([CAR_KM])

    simulator.answerQuestion(CAR_USER, {
      kind: 'choices',
      value: 'propriétaire',
    })
    expect(simulator.getQuestions().missingVariables).toHaveProperty([CAR_KM])
  })

  it('orders remaining questions by category and groups them under questionsByCategories', () => {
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
    expect(questionsByCategories.profil).toContain(AGE)
  })

  it('removes folded and answered questions from remainingQuestions', () => {
    const simulator = createTestSimulator()
    expect(simulator.getQuestions().remainingQuestions).toContain(SURFACE)

    simulator.answerQuestion(SURFACE, { kind: 'number', value: 45 })
    expect(simulator.getQuestions().remainingQuestions).not.toContain(SURFACE)
    expect(
      simulator.getQuestions().remainingQuestionsByCategories.logement
    ).not.toContain(SURFACE)
  })

  it('drops folded steps that are no longer questions in the model', () => {
    const simulator = createTestSimulator({
      foldedSteps: [CAR_KM, 'transport . ancienne question' as DottedName],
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
