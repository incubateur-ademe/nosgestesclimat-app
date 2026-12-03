import { describe, expect, it } from 'vitest'
import type {
  RuleEvaluation,
  RuleEvaluationOutput,
} from '../../../models/types/rule-evaluation.ts'
import type { Metric } from '../../../models/types/rule.ts'
import { computedResultsFactory } from '../../factories/computed-results.factory.ts'
import { COMPUTED_RESULTS_RULE_NAMES } from '../computed-results-rule-names.ts'
import { toComputedResults } from '../to-computed-results.ts'

const SIMULATION_ID = 'simulation'

/** A stored computed results column holding these carbone subcategories, at 0. */
const storedComputedResults = (...carboneSubcategories: string[]) =>
  computedResultsFactory.build({
    carbone: {
      subcategories: Object.fromEntries(
        carboneSubcategories.map((key) => [key, 0])
      ),
    },
  })

/** Every mapped eau subcategory at 0: all of them are aggregated. */
const ZEROED_EAU_SUBCATEGORIES = Object.fromEntries(
  Object.keys(COMPUTED_RESULTS_RULE_NAMES.eau.subcategories).map((key) => [
    key,
    0,
  ])
)

/** An evaluation of the simulation, as the joined read returns it: `null` is
 * the default (carbon) metric. */
const named = (
  name: string,
  metric: Metric | null,
  output: RuleEvaluationOutput
): RuleEvaluation => ({
  simulationId: SIMULATION_ID,
  createdAt: new Date(),
  name,
  metric,
  ...output,
})

describe('toComputedResults', () => {
  it('maps each metric to its computed-results key and takes the bilan from the bilan evaluation', () => {
    expect(
      toComputedResults(
        [
          named('bilan', null, { applicable: true, value: 1000 }),
          named('bilan', 'water', { applicable: true, value: 500 }),
        ],
        storedComputedResults()
      )
    ).toEqual({
      carbone: {
        bilan: 1000,
        categories: {
          alimentation: 0,
          transport: 0,
          logement: 0,
          divers: 0,
          'services sociétaux': 0,
        },
        subcategories: {},
      },
      eau: {
        bilan: 500,
        categories: {
          alimentation: 0,
          transport: 0,
          logement: 0,
          divers: 0,
          'services sociétaux': 0,
        },
        subcategories: ZEROED_EAU_SUBCATEGORIES,
      },
    })
  })

  it('takes each of the five output-contract categories from its evaluation', () => {
    const results = toComputedResults(
      [
        named('alimentation', null, { applicable: true, value: 300 }),
        named('transport', null, { applicable: true, value: 400 }),
        named('logement', null, { applicable: true, value: 200 }),
        named('divers', null, { applicable: true, value: 50 }),
        named('services sociétaux', null, {
          applicable: true,
          value: 50,
        }),
        named('transport', 'water', { applicable: true, value: 200 }),
      ],
      storedComputedResults()
    )

    expect(results.carbone.categories).toEqual({
      alimentation: 300,
      transport: 400,
      logement: 200,
      divers: 50,
      'services sociétaux': 50,
    })
    expect(results.eau.categories.transport).toBe(200)
    expect(results.eau.categories.alimentation).toBe(0)
  })

  it('takes each carbone subcategory the stored column holds from its evaluation, keyed by its full dotted name', () => {
    const results = toComputedResults(
      [
        named('transport . voiture', null, {
          applicable: true,
          value: 123.5,
        }),
        named('transport . avion', null, { applicable: true, value: 45 }),
        named('transport . train', null, { applicable: true, value: 12 }),
      ],
      storedComputedResults('transport . voiture', 'transport . avion')
    )

    expect(results.carbone.subcategories).toEqual({
      'transport . voiture': 123.5,
      'transport . avion': 45,
    })
  })

  it('skips a stored carbone subcategory that is not mapped to a public rule', () => {
    const results = toComputedResults(
      [named('transport . fusée', null, { applicable: true, value: 1 })],
      storedComputedResults('transport . fusée')
    )

    expect(results.carbone.subcategories).toEqual({})
  })

  it('takes every mapped eau subcategory from its water evaluation, whatever the stored column holds', () => {
    const results = toComputedResults(
      [
        named('transport . voiture', 'water', {
          applicable: true,
          value: 67,
        }),
        named('transport . avion', null, { applicable: true, value: 45 }),
      ],
      storedComputedResults()
    )

    expect(results.eau.subcategories).toEqual({
      ...ZEROED_EAU_SUBCATEGORIES,
      'transport . voiture': 67,
    })
  })

  it('ignores the evaluations of public rules that are not part of computedResults', () => {
    const results = toComputedResults(
      [
        named('transport . voiture', null, { applicable: true, value: 100 }),
        named('transport . voiture . km', null, {
          applicable: true,
          value: 12000,
        }),
        named('logement . surface', null, { applicable: true, value: 70 }),
      ],
      storedComputedResults('transport . voiture')
    )

    expect(results.carbone.subcategories).toEqual({
      'transport . voiture': 100,
    })
  })

  it('counts a boolean or string subcategory evaluation as 0, as the client does', () => {
    const results = toComputedResults(
      [
        named('transport . voiture', null, {
          applicable: true,
          value: true,
        }),
        named('transport . train', null, {
          applicable: true,
          value: 'AB-123-CD',
        }),
        named('transport . avion', null, { applicable: true, value: 45 }),
      ],
      storedComputedResults(
        'transport . voiture',
        'transport . train',
        'transport . avion'
      )
    )

    expect(results.carbone.subcategories).toEqual({
      'transport . voiture': 0,
      'transport . train': 0,
      'transport . avion': 45,
    })
  })

  it('counts not applicable, not defined and absent lines as 0', () => {
    const results = toComputedResults(
      [
        named('bilan', null, { applicable: false }),
        named('transport', null, { applicable: undefined }),
        named('logement . chauffage', null, { applicable: false }),
        named('divers . textile', null, { applicable: undefined }),
        // No bilan, category nor subcategory evaluation at all for water.
      ],
      storedComputedResults(
        'logement . chauffage',
        'divers . textile',
        'divers . tabac'
      )
    )

    expect(results.carbone.bilan).toBe(0)
    expect(results.carbone.categories.transport).toBe(0)
    expect(results.carbone.categories.alimentation).toBe(0)
    expect(results.carbone.subcategories).toEqual({
      'logement . chauffage': 0,
      'divers . textile': 0,
      'divers . tabac': 0,
    })
    expect(results.eau).toEqual({
      bilan: 0,
      categories: {
        alimentation: 0,
        transport: 0,
        logement: 0,
        divers: 0,
        'services sociétaux': 0,
      },
      subcategories: ZEROED_EAU_SUBCATEGORIES,
    })
  })
})
