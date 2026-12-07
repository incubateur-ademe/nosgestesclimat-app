import type { Logger } from '../../logger/index.ts'
import { findSimulationComputation } from '../../simulation-computation/repositories/simulation-computations.repository.ts'
import { toComputedResults } from '../helpers/to-computed-results.ts'
import { findPublicRuleEvaluationsBySimulation } from '../repository/rule-evaluations.repository.ts'
import type { Simulation } from '../types/simulation.ts'
import {
  CATEGORIES,
  COMPUTED_RESULTS_METRICS,
  type ComputedResults,
} from '../validators/computed-results.schema.ts'

/** A `computedResults` leaf where the aggregate and the stored column disagree. */
interface ComputedResultsDiff {
  path: string
  aggregatedValue: number | undefined
  storedValue: number | undefined
}

/**
 * Resolves a simulation's `computedResults` from its stored rule evaluations,
 * falling back to the stored column when they cannot be trusted. With
 * `useRuleEvaluations: false`, serves the stored column as is: no evaluation
 * query, no comparison, no log.
 */
export function createResolveComputedResults({
  logger,
  useRuleEvaluations,
}: {
  logger: Logger
  useRuleEvaluations: boolean
}) {
  return async function resolveComputedResults(
    simulation: Simulation
  ): Promise<ComputedResults> {
    const { id: simulationId, computedResults: stored } = simulation

    if (!useRuleEvaluations) {
      return stored
    }

    const scopedLogger = logger.child({
      scope: 'core.service.resolveComputedResults',
      simulationId,
    })

    const evaluations =
      await findPublicRuleEvaluationsBySimulation(simulationId)

    if (evaluations.length === 0) {
      // Failed job, timeout, unsupported model or legacy simulation: warn
      // with the computation status when a row exists, keep the stored column.
      const computation = await findSimulationComputation(simulationId)
      scopedLogger.warn(
        'Simulation has no rule evaluations, falling back to the stored computedResults',
        { simulationId, computationStatus: computation?.status ?? null }
      )
      return stored
    }

    const aggregate = toComputedResults(evaluations, stored)
    const diffs = diffComputedResults(aggregate, stored)
    // A diff needs dev attention: one error per differing leaf; any diff and
    // the stored column wins for the whole `computedResults`.
    for (const { path, aggregatedValue, storedValue } of diffs) {
      scopedLogger.error(
        new Error(
          `Aggregated rule evaluations differ from the stored computedResults at ${path}, keeping the stored column`
        ),
        { simulationId, path, aggregatedValue, storedValue }
      )
    }

    return diffs.length > 0 ? stored : aggregate
  }
}

/** Diffs two `computedResults` leaf-by-leaf, per metric. */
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

    // Compared by exact key: a key present on one side only is a differing leaf.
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
