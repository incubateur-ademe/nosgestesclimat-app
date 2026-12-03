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
 * stored as null. */
const STORED_METRIC: Record<ComputedResultsMetric, Metric | null> = {
  carbone: null,
  eau: 'water',
}

/**
 * Aggregates a simulation's rule evaluations into the `computedResults`
 * shape: the default metric (stored as null) into `carbone`, the water
 * metric into `eau`, each key read from the evaluation of its public rule
 * (see `COMPUTED_RESULTS_RULE_NAMES`).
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
      // Temporary workaround to avoid including carbon subcategories in
      // regions that do not have them, until computed results have the new categories.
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
 * The numeric value of an evaluation, mirroring the client-side computation:
 * a non-number, not applicable or absent line counts as 0.
 */
const numericValue = (evaluation: RuleEvaluation | undefined): number =>
  evaluation?.applicable === true && typeof evaluation.value === 'number'
    ? evaluation.value
    : 0
