import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  BUS,
  CAR_NOTIF_NEVER,
  CAR_PASSENGERS,
  CAR_USER,
  DEVICES,
  HOUSING_TYPE,
  PHONE,
  PUBLIC_TRANSPORT,
  SURFACE,
  TV,
  TWO_WHEELER_USER,
} from '../../__tests__/questions.ts'
import { createTestSimulator } from '../../__tests__/testSimulator.ts'
import type { Simulator } from '../../index.ts'

let simulator: Simulator

beforeEach(() => {
  simulator = createTestSimulator()
})

describe('getQuestion', () => {
  it.each([
    ['bilan', 'notQuestion'],
    [HOUSING_TYPE, 'choices'],
    [SURFACE, 'number'],
    [BUS, 'boolean'],
    [PUBLIC_TRANSPORT, 'selectMosaic'],
    [DEVICES, 'numberMosaic'],
  ] as const)('identifies %s as %s', (dottedName, kind) => {
    expect(simulator.getQuestion(dottedName).kind).toBe(kind)
  })

  it('returns an undefined kind and answer for an unknown rule', () => {
    const unknown = simulator.getQuestion('nope' as DottedName)
    expect(unknown.kind).toBeUndefined()
    expect(unknown.answer).toBeUndefined()
    expect(unknown.outOfBoundsQuestions).toEqual([])
  })

  it('lists mosaic children in full on the parent question', () => {
    expect(simulator.getQuestion(PUBLIC_TRANSPORT).mosaicChildren).toEqual([
      'transport . train . usager',
      'transport . transports commun . métro ou tram . présent',
      'transport . transports commun . bus . présent',
      'transport . transports commun . car . présent',
      'transport . ferry . usager',
    ])
  })

  it('omits non-applicable children of a mosaic with conditional options', () => {
    const appoint = 'logement . chauffage . appoint' as DottedName
    const simulator = createTestSimulator({
      situation: {
        'logement . chauffage . mode': "'individuel'",
        'logement . chauffage . principal': "'électricité'",
        'logement . chauffage . principal . ecs': "'identique'",
      },
    })

    expect(simulator.getQuestion(appoint).mosaicChildren).toEqual([
      'logement . chauffage . appoint . bois . présent',
      'logement . chauffage . appoint . bouteille gaz cuisson . présent',
    ])
  })

  it('surfaces active notifications on their subcategory only and silences them without folding', () => {
    simulator.answerQuestion(CAR_USER, { kind: 'choices', value: 'jamais' })

    expect(simulator.getQuestion(CAR_USER).activeNotifications).toContain(
      CAR_NOTIF_NEVER
    )
    expect(
      simulator.getQuestion(TWO_WHEELER_USER).activeNotifications
    ).not.toContain(CAR_NOTIF_NEVER)
    expect(simulator.getQuestion(SURFACE).activeNotifications).not.toContain(
      CAR_NOTIF_NEVER
    )

    simulator.dismissNotification(CAR_NOTIF_NEVER)

    expect(simulator.situation[CAR_NOTIF_NEVER]).toBe(0)
    expect(simulator.foldedSteps).toEqual([CAR_USER])
    expect(simulator.getQuestion(CAR_USER).activeNotifications).not.toContain(
      CAR_NOTIF_NEVER
    )
  })

  it('checks single numeric floor and ceiling bounds on committed answers', () => {
    const { floor, ceiling, outOfBoundsQuestions } =
      simulator.getQuestion(CAR_PASSENGERS)
    expect({ floor, ceiling }).toEqual({ floor: 1, ceiling: 9 })
    expect(outOfBoundsQuestions).toEqual([])

    simulator.answerQuestion(CAR_PASSENGERS, { kind: 'number', value: 0 })
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual([
      CAR_PASSENGERS,
    ])

    simulator.answerQuestion(CAR_PASSENGERS, { kind: 'number', value: 1 })
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual(
      []
    )

    simulator.answerQuestion(CAR_PASSENGERS, { kind: 'number', value: 9 })
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual(
      []
    )

    simulator.answerQuestion(CAR_PASSENGERS, { kind: 'number', value: 10 })
    expect(simulator.getQuestion(CAR_PASSENGERS).outOfBoundsQuestions).toEqual([
      CAR_PASSENGERS,
    ])
  })

  it('checks each numberMosaic child against its own bounds on committed answers', () => {
    simulator.answerQuestion(DEVICES, {
      kind: 'numberMosaic',
      none: false,
      children: { [PHONE]: 7, [TV]: 7 },
    })
    expect(simulator.getQuestion(DEVICES).outOfBoundsQuestions).toEqual([PHONE])

    simulator.answerQuestion(DEVICES, {
      kind: 'numberMosaic',
      none: false,
      children: { [PHONE]: -1, [TV]: 11 },
    })
    expect(simulator.getQuestion(DEVICES).outOfBoundsQuestions).toEqual([
      PHONE,
      TV,
    ])

    simulator.answerQuestion(DEVICES, {
      kind: 'numberMosaic',
      none: false,
      children: { [PHONE]: 2, [TV]: 2 },
    })
    expect(simulator.getQuestion(DEVICES).outOfBoundsQuestions).toEqual([])
  })

  it('reuses the cached question object per state and question, and invalidates on writes', () => {
    const surface = simulator.getQuestion(SURFACE)
    expect(simulator.getQuestion(SURFACE)).toBe(surface)
    expect(simulator.getQuestion(HOUSING_TYPE)).not.toBe(surface)

    simulator.answerQuestion(SURFACE, { kind: 'number', value: 85 })
    expect(simulator.getQuestion(SURFACE)).not.toBe(surface)
    expect(simulator.getQuestion(SURFACE).value).toBe(85)
  })

  it('returns no outOfBoundsQuestions for non-numeric questions', () => {
    simulator.answerQuestion(PUBLIC_TRANSPORT, {
      kind: 'selectMosaic',
      none: false,
      children: { [BUS]: true },
    })
    expect(
      simulator.getQuestion(PUBLIC_TRANSPORT).outOfBoundsQuestions
    ).toEqual([])
  })
})
