import type { RuleEvaluation } from '../../models/types/rule-evaluation.ts'
import type { Metric } from '../../models/types/rule.ts'
import {
  CATEGORIES,
  COMPUTED_RESULTS_METRICS,
  type ComputedResults,
  type ComputedResultsMetric,
} from '../validators/computed-results.schema.ts'
import { COMPUTED_RESULTS_RULE_NAMES } from './computed-results-rule-names.ts'
import { emptyComputedResults } from './empty-computed-results.ts'

/** The stored metric of each `ComputedResults` key: the default metric is
 * stored as null and maps to `carbone`, the water metric to `eau`. */
const STORED_METRIC: Record<ComputedResultsMetric, Metric | null> = {
  carbone: null,
  eau: 'water',
}

/**
 * Aggregates a simulation's rule evaluations into the `computedResults`
 * shape: the default metric (stored as null) into `carbone`, the water
 * metric into `eau`, each key read from the evaluation of its public rule
 * (see `COMPUTED_RESULTS_RULE_NAMES`). Any other evaluation is not part of
 * `computedResults`.
 *
 * The carbone subcategories vary by model region: only the mapped ones the
 * simulation's `stored` column holds are aggregated. Every mapped eau
 * subcategory is.
 *
 * Every line is a number, mirroring the client-side computation: a boolean or
 * string, not applicable, not defined or absent line counts as 0.
 */
export const toComputedResults = (
  evaluations: RuleEvaluation[],
  storedComputedResults: ComputedResults
): ComputedResults => {
  const results = emptyComputedResults()

  for (const metric of COMPUTED_RESULTS_METRICS) {
    const metricResults = results[metric]
    const ruleNames = COMPUTED_RESULTS_RULE_NAMES[metric]
    const evaluationsByName = new Map(
      evaluations
        .filter((evaluation) => evaluation.metric === STORED_METRIC[metric])
        .map((evaluation) => [evaluation.name, evaluation])
    )

    metricResults.bilan = numericValue(evaluationsByName.get(ruleNames.bilan))

    for (const category of CATEGORIES) {
      metricResults.categories[category] = numericValue(
        evaluationsByName.get(ruleNames.categories[category])
      )
    }

    for (const [key, ruleName] of Object.entries(ruleNames.subcategories)) {
      // Temporary workaround to avoid including some carbon subcategories
      // in regions that to not have them.
      // Once computed results have the new categories this will not be necessary anymore.
      if (
        metric === 'carbone' &&
        !(key in storedComputedResults.carbone.subcategories)
      ) {
        continue
      }
      metricResults.subcategories[key] = numericValue(
        evaluationsByName.get(ruleName)
      )
    }
  }

  return results
}

/**
 * The numeric value of an evaluation, mirroring the client-side computation
 * where a non-number becomes 0: a not applicable or not defined line counts
 * as 0, and so does an absent one.
 */
const numericValue = (evaluation: RuleEvaluation | undefined): number =>
  evaluation?.applicable === true && typeof evaluation.value === 'number'
    ? evaluation.value
    : 0
