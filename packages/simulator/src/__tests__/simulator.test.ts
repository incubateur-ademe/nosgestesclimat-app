import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  createAnswerDrafts,
  createSimulator,
  type AnswerDraftMap,
  type SimulationState,
} from '../index.ts'
import { testModel } from './testSimulator.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName

const noopScheduler = { schedule() {}, cancel() {} }

describe('createSimulator', () => {
  it('binds external state/setState, merges writes in one tick, and resyncs on external reset', () => {
    let state: SimulationState = { situation: {}, foldedSteps: [] }
    const setState = (updater: (prev: SimulationState) => SimulationState) => {
      state = updater(state)
    }

    const sim1 = createSimulator({ model: testModel, state, setState })
    sim1.answerQuestion(CAR_USER, { kind: 'choices', value: 'propriétaire' })
    sim1.answerQuestion(CAR_KM, { kind: 'number', value: 20_000 })

    expect(state.situation).toEqual({
      [CAR_USER]: "'propriétaire'",
      [CAR_KM]: 20_000,
    })
    expect(state.foldedSteps).toEqual([CAR_USER, CAR_KM])

    const sim2 = createSimulator({ model: testModel, state, setState })
    const footprintWithCar = sim2.getNumericValue('bilan')

    state = { situation: {}, foldedSteps: [] }
    const sim3 = createSimulator({ model: testModel, state, setState })
    expect(sim3.getRule(CAR_KM).answer).toEqual({
      kind: 'number',
      value: undefined,
    })
    expect(sim3.getNumericValue('bilan')).not.toBe(footprintWithCar)
  })

  it('isolates reads and writes between two simulators sharing the same compiled model', () => {
    const simA = createSimulator({ model: testModel })
    const simB = createSimulator({ model: testModel })

    simA.answerQuestion(CAR_USER, { kind: 'choices', value: 'propriétaire' })
    simB.answerQuestion(SURFACE, { kind: 'number', value: 120 })

    expect(simA.situation).toEqual({ [CAR_USER]: "'propriétaire'" })
    expect(simB.situation).toEqual({ [SURFACE]: 120 })
    expect(simA.isNotApplicable(CAR_KM)).toBe(false)
    expect(simB.getRule(SURFACE).value).toBe(120)
    expect(simA.getNumericValue('bilan')).not.toBe(
      simB.getNumericValue('bilan')
    )
  })
})

describe('createAnswerDrafts', () => {
  it('binds external drafts/setDrafts and drops a draft when committed', () => {
    let state: SimulationState = { situation: {}, foldedSteps: [] }
    let draftMap: AnswerDraftMap = {}
    const setState = (updater: (prev: SimulationState) => SimulationState) => {
      state = updater(state)
    }
    const setDrafts = (updater: (prev: AnswerDraftMap) => AnswerDraftMap) => {
      draftMap = updater(draftMap)
    }

    const sim1 = createSimulator({ model: testModel, state, setState })
    const drafts1 = createAnswerDrafts({
      simulator: sim1,
      drafts: draftMap,
      setDrafts,
    })
    const surface = drafts1.getQuestion(SURFACE, noopScheduler)
    if (surface.kind !== 'number') throw new Error('Expected number')
    surface.onChange(85)

    expect(state.situation).toEqual({})
    expect(draftMap).toEqual({ [SURFACE]: { kind: 'number', value: 85 } })

    const drafts2 = createAnswerDrafts({
      simulator: sim1,
      drafts: draftMap,
      setDrafts,
    })
    expect(drafts2.getQuestion(SURFACE)).toMatchObject({
      kind: 'number',
      answer: 85,
    })
    expect(sim1.getRule(SURFACE).answer).toEqual({
      kind: 'number',
      value: undefined,
    })

    drafts2.commitDraft(SURFACE)

    expect(draftMap).toEqual({})
    expect(state.situation).toEqual({ [SURFACE]: 85 })
    expect(state.foldedSteps).toEqual([SURFACE])
  })

  it('works in standalone mode without external state or draft setters', () => {
    const simulator = createSimulator({ model: testModel })
    const answerDrafts = createAnswerDrafts({ simulator })

    const surface = answerDrafts.getQuestion(SURFACE, noopScheduler)
    if (surface.kind !== 'number') throw new Error('Expected number')
    surface.onChange(50)
    expect(simulator.situation).toEqual({})
    expect(answerDrafts.getQuestion(SURFACE)).toMatchObject({
      kind: 'number',
      answer: 50,
    })

    answerDrafts.commitDraft(SURFACE)
    expect(answerDrafts.drafts).toEqual({})
    expect(simulator.situation).toEqual({ [SURFACE]: 50 })
    expect(simulator.foldedSteps).toEqual([SURFACE])
  })
})
