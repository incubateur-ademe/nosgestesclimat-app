import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  createAnswerDrafts,
  type AnswerDrafts,
  type CommitScheduler,
  type Simulator,
} from '../index.ts'
import { createTestSimulator } from './testSimulator.ts'

const noopScheduler: CommitScheduler = { schedule() {}, cancel() {} }

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_PASSENGERS = 'transport . voiture . voyageurs' satisfies DottedName
const CAR_NOTIF_NEVER =
  'transport . voiture . notif non utilisateur' satisfies DottedName
const TWO_WHEELER_USER = 'transport . deux roues . usager' satisfies DottedName
const SURFACE = 'logement . surface' satisfies DottedName
const HOUSING_TYPE = 'logement . type' satisfies DottedName
const PUBLIC_TRANSPORT = 'transport . transports commun' satisfies DottedName
const BUS = 'transport . transports commun . bus . présent' satisfies DottedName
const DEVICES = 'divers . numérique . appareils' satisfies DottedName
const PHONE =
  'divers . numérique . appareils . téléphone . nombre' satisfies DottedName
const TV = 'divers . numérique . appareils . TV . nombre' satisfies DottedName

let simulator: Simulator
let answerDrafts: AnswerDrafts

beforeEach(() => {
  simulator = createTestSimulator()
  answerDrafts = createAnswerDrafts({ simulator })
})

describe('getRule', () => {
  it.each([
    ['bilan', 'notQuestion'],
    [HOUSING_TYPE, 'choices'],
    [SURFACE, 'number'],
    [BUS, 'boolean'],
    [PUBLIC_TRANSPORT, 'selectMosaic'],
    [DEVICES, 'numberMosaic'],
  ] as const)('identifies %s as %s', (dottedName, kind) => {
    expect(simulator.getRule(dottedName).kind).toBe(kind)
  })

  it('returns undefined kind for an unknown rule and notQuestion for a non-question rule', () => {
    const unknown = answerDrafts.getQuestion('nope' as DottedName)
    expect(unknown.kind).toBeUndefined()
    expect(unknown.outOfBoundsQuestions).toEqual([])
    expect(simulator.getRule('nope' as DottedName).answer).toBeUndefined()

    expect(answerDrafts.getQuestion('bilan').kind).toBe('notQuestion')
  })

  it('lists mosaic children in full on the parent question', () => {
    expect(simulator.getRule(PUBLIC_TRANSPORT).mosaicChildren).toEqual([
      'transport . train . usager',
      'transport . transports commun . métro ou tram . présent',
      'transport . transports commun . bus . présent',
      'transport . transports commun . car . présent',
      'transport . ferry . usager',
    ])
  })

  it('surfaces active notifications on their subcategory only and silences them without folding', () => {
    simulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })

    expect(simulator.getRule(CAR_USER).activeNotifications).toContain(
      CAR_NOTIF_NEVER
    )
    expect(
      simulator.getRule(TWO_WHEELER_USER).activeNotifications
    ).not.toContain(CAR_NOTIF_NEVER)
    expect(simulator.getRule(SURFACE).activeNotifications).not.toContain(
      CAR_NOTIF_NEVER
    )

    simulator.dismissNotification(CAR_NOTIF_NEVER)

    expect(simulator.situation[CAR_NOTIF_NEVER]).toBe(0)
    expect(simulator.foldedSteps).toEqual([CAR_USER])
    expect(simulator.getRule(CAR_USER).activeNotifications).not.toContain(
      CAR_NOTIF_NEVER
    )
  })
})

describe('bounds and outOfBoundsQuestions', () => {
  const stageNumber = (question: DottedName, value: number) => {
    const view = answerDrafts.getQuestion(question, noopScheduler)
    if (view.kind !== 'number') throw new Error(`Expected number`)
    view.onChange(value)
  }

  const stageMosaicNumber = (child: DottedName, value: number) => {
    const view = answerDrafts.getQuestion(DEVICES, noopScheduler)
    if (view.kind !== 'numberMosaic') throw new Error(`Expected numberMosaic`)
    const entry = view.children.find((item) => item.dottedName === child)
    if (!entry) throw new Error(`Expected ${child} in mosaic children`)
    entry.onChange(value)
  }

  it('checks single numeric floor and ceiling bounds, including staged drafts', () => {
    const { floor, ceiling, outOfBoundsQuestions } =
      simulator.getRule(CAR_PASSENGERS)
    expect({ floor, ceiling }).toEqual({ floor: 1, ceiling: 9 })
    expect(outOfBoundsQuestions).toEqual([])

    stageNumber(CAR_PASSENGERS, 0)
    expect(
      answerDrafts.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions
    ).toEqual([CAR_PASSENGERS])
    expect(simulator.getRule(CAR_PASSENGERS).outOfBoundsQuestions).toEqual([])

    stageNumber(CAR_PASSENGERS, 1)
    expect(
      answerDrafts.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions
    ).toEqual([])

    stageNumber(CAR_PASSENGERS, 9)
    expect(
      answerDrafts.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions
    ).toEqual([])

    stageNumber(CAR_PASSENGERS, 10)
    expect(
      answerDrafts.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions
    ).toEqual([CAR_PASSENGERS])

    answerDrafts.commitDraft(CAR_PASSENGERS)
    expect(simulator.getRule(CAR_PASSENGERS).outOfBoundsQuestions).toEqual([
      CAR_PASSENGERS,
    ])
  })

  it('checks each numberMosaic child against its own bounds, including drafts', () => {
    stageMosaicNumber(PHONE, 7)
    stageMosaicNumber(TV, 7)
    expect(answerDrafts.getQuestion(DEVICES).outOfBoundsQuestions).toEqual([
      PHONE,
    ])

    stageMosaicNumber(PHONE, -1)
    stageMosaicNumber(TV, 11)
    expect(answerDrafts.getQuestion(DEVICES).outOfBoundsQuestions).toEqual([
      PHONE,
      TV,
    ])

    stageMosaicNumber(PHONE, 2)
    stageMosaicNumber(TV, 2)
    expect(answerDrafts.getQuestion(DEVICES).outOfBoundsQuestions).toEqual([])
  })

  it('returns no outOfBoundsQuestions for non-numeric questions', () => {
    simulator.answerQuestion(PUBLIC_TRANSPORT, {
      kind: 'selectMosaic',
      none: false,
      children: { [BUS]: true },
    })
    expect(simulator.getRule(PUBLIC_TRANSPORT).outOfBoundsQuestions).toEqual([])
  })
})
