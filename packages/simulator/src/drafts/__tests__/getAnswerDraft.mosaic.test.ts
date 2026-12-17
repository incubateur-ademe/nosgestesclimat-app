import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  BUS,
  DEVICES,
  PUBLIC_TRANSPORT,
  TRAIN,
} from '../../__tests__/questions.ts'
import {
  createTestAnswerEditor,
  createTestSimulator,
  getTestAnswerDraftView,
  noopScheduler,
} from '../../__tests__/testSimulator.ts'
import { type AnswerEditor, type Simulator } from '../../index.ts'

let simulator: Simulator
let answerEditor: AnswerEditor

beforeEach(() => {
  simulator = createTestSimulator()
  answerEditor = createTestAnswerEditor(simulator)
})

const selectMosaic = (question: DottedName) => {
  const answer = getTestAnswerDraftView(simulator, answerEditor, question)
  if (answer?.kind !== 'selectMosaic') {
    throw new Error(
      `Expected selectMosaic for ${question}, got ${answer?.kind}`
    )
  }
  const { isMissing, mosaicChildren } = simulator.getQuestion(question)
  return { ...answer, isMissing, mosaicChildren }
}

const numberMosaic = (question: DottedName) => {
  const answer = getTestAnswerDraftView(simulator, answerEditor, question)
  if (answer?.kind !== 'numberMosaic') {
    throw new Error(
      `Expected numberMosaic for ${question}, got ${answer?.kind}`
    )
  }
  const { isMissing, mosaicChildren } = simulator.getQuestion(question)
  return { ...answer, isMissing, mosaicChildren }
}

const childOf = <T extends { dottedName: DottedName }>(
  children: T[],
  dottedName: DottedName
): T => {
  const child = children.find((entry) => entry.dottedName === dottedName)
  if (!child) throw new Error(`Expected ${dottedName} in mosaic children`)
  return child
}

const childValues = <V>(
  children: Array<{ dottedName: DottedName; value: V }>
) =>
  Object.fromEntries(children.map((child) => [child.dottedName, child.value]))

const WOOD_HEATING_SITUATION = {
  'logement . chauffage . mode': "'individuel'",
  'logement . chauffage . principal': "'PAC air eau'",
  'logement . chauffage . principal . ecs': "'identique'",
  'logement . chauffage . appoint . bois . présent': 'oui',
}
const WOOD_SYSTEM = 'logement . chauffage . bois . système' as DottedName
const WOOD_STOVE = `${WOOD_SYSTEM} . poêle bûches . présent` as DottedName
const WOOD_BOILER = `${WOOD_SYSTEM} . chaudière bûches . présent` as DottedName

describe('selectMosaic', () => {
  it('initializes sibling children to non on first selection and folds only the parent', () => {
    childOf(selectMosaic(PUBLIC_TRANSPORT).children, BUS).onChange(true)

    expect(simulator.situation).toMatchObject({
      [BUS]: 'oui',
      [TRAIN]: 'non',
    })
    expect(simulator.foldedSteps).toEqual([PUBLIC_TRANSPORT])
    const after = selectMosaic(PUBLIC_TRANSPORT)
    expect(after).toMatchObject({ isMissing: false, none: false })
    expect(childValues(after.children)).toMatchObject({
      [BUS]: true,
      [TRAIN]: false,
    })
  })

  it('withdraws every child and leaves none false when the last selected child is unchecked', () => {
    const children = selectMosaic(PUBLIC_TRANSPORT).mosaicChildren

    childOf(selectMosaic(PUBLIC_TRANSPORT).children, BUS).onChange(true)
    childOf(selectMosaic(PUBLIC_TRANSPORT).children, BUS).onChange(false)

    const after = selectMosaic(PUBLIC_TRANSPORT)
    expect(after.isMissing).toBe(true)
    expect(after.none).toBe(false)
    expect(childValues(after.children)).toEqual(
      Object.fromEntries(children.map((child) => [child, undefined]))
    )
    for (const child of children) {
      expect(simulator.situation[child]).toBeUndefined()
    }
  })

  it('keeps other selected children when unchecking one of several', () => {
    childOf(selectMosaic(PUBLIC_TRANSPORT).children, BUS).onChange(true)
    childOf(selectMosaic(PUBLIC_TRANSPORT).children, TRAIN).onChange(true)
    childOf(selectMosaic(PUBLIC_TRANSPORT).children, BUS).onChange(false)

    expect(simulator.situation).toMatchObject({
      [BUS]: 'non',
      [TRAIN]: 'oui',
    })
    const after = selectMosaic(PUBLIC_TRANSPORT)
    expect(after.none).toBe(false)
    expect(childValues(after.children)).toMatchObject({
      [BUS]: false,
      [TRAIN]: true,
    })
  })

  it('toggles none between writing non on every child and withdrawing every child', () => {
    const children = selectMosaic(PUBLIC_TRANSPORT).mosaicChildren

    selectMosaic(PUBLIC_TRANSPORT).onNoneChange(true)
    expect(selectMosaic(PUBLIC_TRANSPORT)).toMatchObject({
      isMissing: false,
      none: true,
    })
    for (const child of children) {
      expect(simulator.situation[child]).toBe('non')
    }

    selectMosaic(PUBLIC_TRANSPORT).onNoneChange(false)
    expect(selectMosaic(PUBLIC_TRANSPORT)).toMatchObject({
      isMissing: true,
      none: false,
    })
    for (const child of children) {
      expect(simulator.situation[child]).toBeUndefined()
    }
  })

  it('clears none when selecting a child afterward', () => {
    selectMosaic(PUBLIC_TRANSPORT).onNoneChange(true)
    childOf(selectMosaic(PUBLIC_TRANSPORT).children, BUS).onChange(true)

    expect(simulator.situation[BUS]).toBe('oui')
    const after = selectMosaic(PUBLIC_TRANSPORT)
    expect(after.none).toBe(false)
    expect(childValues(after.children)).toMatchObject({ [BUS]: true })
  })
})

describe('selectMosaic with non-applicable children', () => {
  beforeEach(() => {
    simulator = createTestSimulator({
      situation: { ...WOOD_HEATING_SITUATION },
    })
    answerEditor = createTestAnswerEditor(simulator)
  })

  it('hides non-applicable children from the mosaic view', () => {
    const mosaic = selectMosaic(WOOD_SYSTEM)

    expect(mosaic.mosaicChildren).not.toContain(WOOD_BOILER)
    expect(mosaic.children.map((child) => child.dottedName)).not.toContain(
      WOOD_BOILER
    )
  })

  it('keeps conditionally displayed children when their option applies', () => {
    simulator = createTestSimulator({
      situation: {
        'logement . chauffage . mode': "'individuel'",
        'logement . chauffage . principal': "'bois'",
        'logement . chauffage . principal . ecs': "'électricité'",
      },
    })
    answerEditor = createTestAnswerEditor(simulator)

    const mosaic = selectMosaic(WOOD_SYSTEM)

    expect(mosaic.mosaicChildren).toContain(WOOD_BOILER)
    expect(mosaic.children.map((child) => child.dottedName)).toContain(
      WOOD_BOILER
    )
  })

  it('keeps none selected when a child is not applicable', () => {
    selectMosaic(WOOD_SYSTEM).onNoneChange(true)

    const after = selectMosaic(WOOD_SYSTEM)
    expect(after).toMatchObject({ isMissing: false, none: true })
    expect(childValues(after.children)).toMatchObject({ [WOOD_STOVE]: false })
  })

  it('toggles none off when some children are not applicable', () => {
    selectMosaic(WOOD_SYSTEM).onNoneChange(true)
    const checked = selectMosaic(WOOD_SYSTEM)
    expect(checked.none).toBe(true)
    checked.onNoneChange(!checked.none)

    expect(selectMosaic(WOOD_SYSTEM)).toMatchObject({
      isMissing: true,
      none: false,
    })
  })

  it('withdraws the answer when unchecking the last selected child beside a non-applicable sibling', () => {
    childOf(selectMosaic(WOOD_SYSTEM).children, WOOD_STOVE).onChange(true)
    childOf(selectMosaic(WOOD_SYSTEM).children, WOOD_STOVE).onChange(false)

    const after = selectMosaic(WOOD_SYSTEM)
    expect(after).toMatchObject({ isMissing: true, none: false })
    for (const child of after.mosaicChildren) {
      expect(simulator.situation[child]).toBeUndefined()
    }
  })
})

describe('numberMosaic', () => {
  it('writes untouched children as 0 on first edit and round-trips values', () => {
    const [first, second] = numberMosaic(DEVICES).mosaicChildren

    childOf(numberMosaic(DEVICES).children, first).onChange(2)

    expect(simulator.situation).toMatchObject({
      [first]: 2,
      [second]: 0,
    })
    const after = numberMosaic(DEVICES)
    expect(after).toMatchObject({ isMissing: false, none: false })
    expect(childValues(after.children)).toMatchObject({
      [first]: 2,
      [second]: 0,
    })
  })

  it('toggles none between writing 0 on every child and withdrawing every child', () => {
    const children = numberMosaic(DEVICES).mosaicChildren

    numberMosaic(DEVICES).onNoneChange(true)
    expect(numberMosaic(DEVICES)).toMatchObject({
      isMissing: false,
      none: true,
    })
    for (const child of children) {
      expect(simulator.situation[child]).toBe(0)
    }

    numberMosaic(DEVICES).onNoneChange(false)
    expect(numberMosaic(DEVICES)).toMatchObject({
      isMissing: true,
      none: false,
    })
    for (const child of children) {
      expect(simulator.situation[child]).toBeUndefined()
    }
  })

  it('clears none when entering a positive count afterward', () => {
    const first = numberMosaic(DEVICES).mosaicChildren[0]

    numberMosaic(DEVICES).onNoneChange(true)
    childOf(numberMosaic(DEVICES).children, first).onChange(3)

    expect(simulator.situation[first]).toBe(3)
    const after = numberMosaic(DEVICES)
    expect(after.none).toBe(false)
    expect(childValues(after.children)).toMatchObject({ [first]: 3 })
  })

  it('withdraws every child when all children are emptied to undefined before commit', () => {
    answerEditor = createTestAnswerEditor(simulator, {
      scheduler: noopScheduler,
    })
    const children = numberMosaic(DEVICES).mosaicChildren

    numberMosaic(DEVICES).onNoneChange(true)
    for (const child of children) {
      const answer = getTestAnswerDraftView(simulator, answerEditor, DEVICES)
      if (answer?.kind !== 'numberMosaic') {
        throw new Error('Expected numberMosaic')
      }
      childOf(answer.children, child).onChange(undefined)
    }
    answerEditor.commit()

    expect(numberMosaic(DEVICES).isMissing).toBe(true)
    for (const child of children) {
      expect(simulator.situation[child]).toBeUndefined()
    }
  })
})
