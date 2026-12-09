import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { describe, expect, it } from 'vitest'
import {
  createSimulator,
  type QuestionDrafts,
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

  it('binds external drafts/setDrafts and drops a draft when committed', () => {
    let state: SimulationState = { situation: {}, foldedSteps: [] }
    let drafts: QuestionDrafts = {}
    const setState = (updater: (prev: SimulationState) => SimulationState) => {
      state = updater(state)
    }
    const setDrafts = (updater: (prev: QuestionDrafts) => QuestionDrafts) => {
      drafts = updater(drafts)
    }

    const sim1 = createSimulator({
      model: testModel,
      state,
      setState,
      drafts,
      setDrafts,
    })
    const surface = sim1.getQuestion(SURFACE, noopScheduler)
    if (surface.kind !== 'number') throw new Error('Expected number')
    surface.onChange(85)

    expect(state.situation).toEqual({})
    expect(drafts).toEqual({ [SURFACE]: { kind: 'number', value: 85 } })

    const sim2 = createSimulator({
      model: testModel,
      state,
      setState,
      drafts,
      setDrafts,
    })
    expect(sim2.getRule(SURFACE).answer).toEqual({
      kind: 'number',
      value: 85,
    })

    sim2.commitDraft(SURFACE)

    expect(drafts).toEqual({})
    expect(state.situation).toEqual({ [SURFACE]: 85 })
    expect(state.foldedSteps).toEqual([SURFACE])
  })

  it('works in standalone mode without external state or draft setters', () => {
    const standalone = createSimulator({ model: testModel })

    const surface = standalone.getQuestion(SURFACE, noopScheduler)
    if (surface.kind !== 'number') throw new Error('Expected number')
    surface.onChange(50)
    expect(standalone.situation).toEqual({})
    expect(standalone.getRule(SURFACE).answer).toEqual({
      kind: 'number',
      value: 50,
    })

    standalone.commitDraft(SURFACE)
    expect(standalone.drafts).toEqual({})
    expect(standalone.situation).toEqual({ [SURFACE]: 50 })
    expect(standalone.foldedSteps).toEqual([SURFACE])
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
