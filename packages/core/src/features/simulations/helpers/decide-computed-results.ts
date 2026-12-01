import type { RuleEvaluation } from '../../models/types/rule-evaluation.ts'
import {
  CATEGORIES,
  COMPUTED_RESULTS_METRICS,
  type ComputedResults,
} from '../validators/computed-results.schema.ts'
import { toComputedResults } from './to-computed-results.ts'

/** A leaf of a `ComputedResults` where the aggregate and the stored column
 * disagree: `bilan`, a category or a subcategory key, per metric. */
export interface ComputedResultsDiff {
  path: string
  aggregatedValue: number | undefined
  storedValue: number | undefined
}

/**
 * Decides a completed simulation's `computedResults` between the aggregate of
 * its rule evaluations, the server-computed footprint, and its stored column:
 *
 * - No evaluation: the stored column, no diff. The caller tells this case
 *   apart by the empty evaluations.
 * - Otherwise the aggregate is diffed leaf by leaf against the stored column.
 *   Any diff and the column wins for the whole `computedResults`; none and the
 *   aggregate is served.
 */
export const decideComputedResults = (
  evaluations: RuleEvaluation[],
  stored: ComputedResults
): { value: ComputedResults; diffs: ComputedResultsDiff[] } => {
  if (evaluations.length === 0) return { value: stored, diffs: [] }

  const aggregate = toComputedResults(evaluations)
  const diffs = diffComputedResults(aggregate, stored)

  return { value: diffs.length > 0 ? stored : aggregate, diffs }
}

/** Diffs two `computedResults` leaf-by-leaf, per metric: `bilan`, each
 * category, each subcategory key compared by exact key — a key present on one
 * side only is a differing leaf. */
const diffComputedResults = (
  aggregate: ComputedResults,
  stored: ComputedResults
): ComputedResultsDiff[] => {
  const diffs: ComputedResultsDiff[] = []

  for (const metric of COMPUTED_RESULTS_METRICS) {
    const aggregatedMetric = aggregate[metric]
    const storedMetric = stored[metric]

    if (aggregatedMetric.bilan !== storedMetric.bilan) {
      diffs.push({
        path: `${metric}.bilan`,
        aggregatedValue: aggregatedMetric.bilan,
        storedValue: storedMetric.bilan,
      })
    }

    for (const category of CATEGORIES) {
      const aggregatedValue = aggregatedMetric.categories[category]
      const storedValue = storedMetric.categories[category]
      if (aggregatedValue !== storedValue) {
        diffs.push({
          path: `${metric}.categories.${category}`,
          aggregatedValue,
          storedValue,
        })
      }
    }

    const subcategoryKeys = new Set([
      ...Object.keys(aggregatedMetric.subcategories),
      ...Object.keys(storedMetric.subcategories),
    ])
    for (const key of subcategoryKeys) {
      const aggregatedValue = aggregatedMetric.subcategories[key]
      const storedValue = storedMetric.subcategories[key]
      if (aggregatedValue !== storedValue) {
        diffs.push({
          path: `${metric}.subcategories[${key}]`,
          aggregatedValue,
          storedValue,
        })
      }
    }
  }

  return diffs
}
