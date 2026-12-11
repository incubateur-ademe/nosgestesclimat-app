import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'
import {
  createAnswerDrafts,
  createFormFlow,
  getFormNavigation,
  type CommitScheduler,
} from '../../index.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const CAR_PASSENGERS = 'transport . voiture . voyageurs' satisfies DottedName
const MEALS =
  'alimentation . déjeuner et dîner . par semaine' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName

const noopScheduler: CommitScheduler = { schedule() {}, cancel() {} }

const baseQuestions = createTestSimulator().getQuestions().relevantQuestions

describe('getFormNavigation', () => {
  it('computes canGoNext from fold status and live draft bounds', () => {
    const simulator = createTestSimulator({
      situation: { [CAR_USER]: "'propriétaire'" },
      foldedSteps: [CAR_USER, CAR_KM],
    })
    const answerDrafts = createAnswerDrafts({ simulator })
    const flow = createFormFlow({
      simulator,
      requestedQuestion: CAR_PASSENGERS,
      isDebug: true,
    })

    expect(flow.currentQuestion).toBe(CAR_PASSENGERS)
    expect(getFormNavigation(flow, answerDrafts).canGoNext).toBe(false)

    answerDrafts.answerQuestion(CAR_PASSENGERS, { kind: 'number', value: 2 })
    expect(getFormNavigation(flow, answerDrafts).canGoNext).toBe(true)

    const view = answerDrafts.getQuestion(CAR_PASSENGERS, noopScheduler)
    if (view.kind !== 'number') throw new Error('Expected number')
    view.onChange(10)
    expect(getFormNavigation(flow, answerDrafts).canGoNext).toBe(false)

    view.onChange(3)
    expect(getFormNavigation(flow, answerDrafts).canGoNext).toBe(true)
  })

  it('allows advancing from an answered forgotten question that is not folded', () => {
    const last = baseQuestions.at(-1)!
    const firstChild = createTestSimulator().getRule(MEALS).mosaicChildren[0]
    const simulator = createTestSimulator({
      situation: { [firstChild]: 2 },
      foldedSteps: baseQuestions.filter((question) => question !== MEALS),
    })
    const answerDrafts = createAnswerDrafts({ simulator })
    const flow = createFormFlow({
      simulator,
      requestedQuestion: last,
    })

    expect(flow.forgottenQuestions).toContain(MEALS)
    flow.goNext()
    expect(flow.currentQuestion).toBe(MEALS)
    expect(simulator.getRule(MEALS).isFolded).toBe(false)
    expect(simulator.getRule(MEALS).isMissing).toBe(false)
    expect(getFormNavigation(flow, answerDrafts).canGoNext).toBe(true)
  })

  it('commits pending drafts on goNext before advancing', () => {
    const simulator = createTestSimulator({
      foldedSteps: [SURFACE],
    })
    const answerDrafts = createAnswerDrafts({ simulator })
    const flow = createFormFlow({
      simulator,
      requestedQuestion: SURFACE,
    })

    const surface = answerDrafts.getQuestion(SURFACE, noopScheduler)
    if (surface.kind !== 'number') throw new Error('Expected number')
    surface.onChange(75)
    expect(simulator.situation[SURFACE]).toBeUndefined()

    const next = getFormNavigation(flow, answerDrafts).goNext()
    expect(next.kind).toBe('question')
    expect(simulator.situation[SURFACE]).toBe(75)
    expect(answerDrafts.drafts[SURFACE]).toBeUndefined()
  })

  it('relays hasPrev, hasNext, and goPrev from the form flow', () => {
    const [first, second] = baseQuestions
    const simulator = createTestSimulator({ foldedSteps: [first] })
    const answerDrafts = createAnswerDrafts({ simulator })
    const flow = createFormFlow({
      simulator,
      requestedQuestion: second,
    })

    const nav = getFormNavigation(flow, answerDrafts)
    expect(nav.hasPrev).toBe(true)
    expect(nav.hasNext).toBe(true)
    expect(nav.goPrev()).toEqual({ kind: 'question', question: first })
    expect(getFormNavigation(flow, answerDrafts).hasPrev).toBe(false)
  })
})
