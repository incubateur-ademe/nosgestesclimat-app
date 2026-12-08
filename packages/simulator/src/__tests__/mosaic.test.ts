import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it } from 'vitest'
import { setChild, setNone, type Answer, type Simulator } from '../index.ts'
import { createTestSimulator } from './testSimulator.ts'

const PUBLIC_TRANSPORT = 'transport . transports commun' satisfies DottedName
const BUS = 'transport . transports commun . bus . présent' satisfies DottedName
const TRAIN = 'transport . train . usager' satisfies DottedName
const DEVICES = 'divers . numérique . appareils' satisfies DottedName

let simulator: Simulator

beforeEach(() => {
  simulator = createTestSimulator()
})

const selectAnswer = (question: DottedName) =>
  simulator.getRule(question).answer as Answer<'selectMosaic'>

const numberAnswer = (question: DottedName) =>
  simulator.getRule(question).answer as Answer<'numberMosaic'>

describe('selectMosaic', () => {
  it('initializes sibling children to non on first selection and folds only the parent', () => {
    const initial = simulator.getRule(PUBLIC_TRANSPORT)
    const next = setChild(
      initial.answer as Answer<'selectMosaic'>,
      initial.mosaicChildren,
      BUS,
      true
    )

    simulator.answerQuestion(PUBLIC_TRANSPORT, next)

    expect(simulator.situation).toMatchObject({
      [BUS]: 'oui',
      [TRAIN]: 'non',
    })
    expect(simulator.foldedSteps).toEqual([PUBLIC_TRANSPORT])
    expect(simulator.getRule(PUBLIC_TRANSPORT)).toMatchObject({
      isMissing: false,
      answer: {
        kind: 'selectMosaic',
        none: false,
        children: { [BUS]: true, [TRAIN]: false },
      },
    })
  })

  it('withdraws every child and leaves none false when the last selected child is unchecked', () => {
    const children = simulator.getRule(PUBLIC_TRANSPORT).mosaicChildren

    simulator.answerQuestion(
      PUBLIC_TRANSPORT,
      setChild(selectAnswer(PUBLIC_TRANSPORT), children, BUS, true)
    )
    simulator.answerQuestion(
      PUBLIC_TRANSPORT,
      setChild(selectAnswer(PUBLIC_TRANSPORT), children, BUS, false)
    )

    const after = simulator.getRule(PUBLIC_TRANSPORT)
    expect(after.isMissing).toBe(true)
    expect(after.answer).toEqual({
      kind: 'selectMosaic',
      none: false,
      children: Object.fromEntries(children.map((child) => [child, undefined])),
    })
    for (const child of children) {
      expect(simulator.situation[child]).toBeUndefined()
    }
  })

  it('keeps other selected children when unchecking one of several', () => {
    const children = simulator.getRule(PUBLIC_TRANSPORT).mosaicChildren

    simulator.answerQuestion(
      PUBLIC_TRANSPORT,
      setChild(selectAnswer(PUBLIC_TRANSPORT), children, BUS, true)
    )
    simulator.answerQuestion(
      PUBLIC_TRANSPORT,
      setChild(selectAnswer(PUBLIC_TRANSPORT), children, TRAIN, true)
    )
    simulator.answerQuestion(
      PUBLIC_TRANSPORT,
      setChild(selectAnswer(PUBLIC_TRANSPORT), children, BUS, false)
    )

    expect(simulator.situation).toMatchObject({
      [BUS]: 'non',
      [TRAIN]: 'oui',
    })
    expect(simulator.getRule(PUBLIC_TRANSPORT).answer).toMatchObject({
      none: false,
      children: { [BUS]: false, [TRAIN]: true },
    })
  })

  it('toggles none between writing non on every child and withdrawing every child', () => {
    const children = simulator.getRule(PUBLIC_TRANSPORT).mosaicChildren

    simulator.answerQuestion(PUBLIC_TRANSPORT, setNone('selectMosaic', true))
    expect(simulator.getRule(PUBLIC_TRANSPORT)).toMatchObject({
      isMissing: false,
      answer: { kind: 'selectMosaic', none: true },
    })
    for (const child of children) {
      expect(simulator.situation[child]).toBe('non')
    }

    simulator.answerQuestion(PUBLIC_TRANSPORT, setNone('selectMosaic', false))
    expect(simulator.getRule(PUBLIC_TRANSPORT)).toMatchObject({
      isMissing: true,
      answer: { kind: 'selectMosaic', none: false },
    })
    for (const child of children) {
      expect(simulator.situation[child]).toBeUndefined()
    }
  })

  it('clears none when selecting a child afterward', () => {
    const children = simulator.getRule(PUBLIC_TRANSPORT).mosaicChildren

    simulator.answerQuestion(PUBLIC_TRANSPORT, setNone('selectMosaic', true))
    simulator.answerQuestion(
      PUBLIC_TRANSPORT,
      setChild(selectAnswer(PUBLIC_TRANSPORT), children, BUS, true)
    )

    expect(simulator.situation[BUS]).toBe('oui')
    expect(simulator.getRule(PUBLIC_TRANSPORT).answer).toMatchObject({
      none: false,
      children: { [BUS]: true },
    })
  })
})

describe('numberMosaic', () => {
  it('writes untouched children as 0 on first edit and round-trips values', () => {
    const initial = simulator.getRule(DEVICES)
    const [first, second] = initial.mosaicChildren

    simulator.answerQuestion(
      DEVICES,
      setChild(
        initial.answer as Answer<'numberMosaic'>,
        initial.mosaicChildren,
        first,
        2
      )
    )

    expect(simulator.situation).toMatchObject({
      [first]: 2,
      [second]: 0,
    })
    expect(simulator.getRule(DEVICES)).toMatchObject({
      isMissing: false,
      answer: {
        kind: 'numberMosaic',
        none: false,
        children: { [first]: 2, [second]: 0 },
      },
    })
  })

  it('toggles none between writing 0 on every child and withdrawing every child', () => {
    const children = simulator.getRule(DEVICES).mosaicChildren

    simulator.answerQuestion(DEVICES, setNone('numberMosaic', true))
    expect(simulator.getRule(DEVICES)).toMatchObject({
      isMissing: false,
      answer: { kind: 'numberMosaic', none: true },
    })
    for (const child of children) {
      expect(simulator.situation[child]).toBe(0)
    }

    simulator.answerQuestion(DEVICES, setNone('numberMosaic', false))
    expect(simulator.getRule(DEVICES)).toMatchObject({
      isMissing: true,
      answer: { kind: 'numberMosaic', none: false },
    })
    for (const child of children) {
      expect(simulator.situation[child]).toBeUndefined()
    }
  })

  it('clears none when entering a positive count afterward', () => {
    const children = simulator.getRule(DEVICES).mosaicChildren
    const first = children[0]

    simulator.answerQuestion(DEVICES, setNone('numberMosaic', true))
    simulator.answerQuestion(
      DEVICES,
      setChild(numberAnswer(DEVICES), children, first, 3)
    )

    expect(simulator.situation[first]).toBe(3)
    expect(simulator.getRule(DEVICES).answer).toMatchObject({
      none: false,
      children: { [first]: 3 },
    })
  })

  it('withdraws every child when all children are emptied to undefined', () => {
    const children = simulator.getRule(DEVICES).mosaicChildren
    const emptyAnswer: Answer<'numberMosaic'> = {
      kind: 'numberMosaic',
      none: false,
      children: Object.fromEntries(children.map((child) => [child, undefined])),
    }

    simulator.answerQuestion(DEVICES, setNone('numberMosaic', true))
    simulator.answerQuestion(DEVICES, emptyAnswer)

    expect(simulator.getRule(DEVICES).isMissing).toBe(true)
    for (const child of children) {
      expect(simulator.situation[child]).toBeUndefined()
    }
  })
})
