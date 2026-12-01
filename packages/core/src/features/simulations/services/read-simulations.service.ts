import type { Logger } from '../../logger/index.ts'
import { findSimulationComputationsBySimulations } from '../../simulation-computation/repositories/simulation-computations.repository.ts'
import { decideComputedResults } from '../helpers/decide-computed-results.ts'
import { migrateSimulationIfNeeded } from '../helpers/migrate-simulation.ts'
import { isSimulationCompleted } from '../helpers/simulation-guards.ts'
import { findRuleEvaluationsBySimulations } from '../repository/rule-evaluations.repository.ts'
import type { Simulation } from '../types/simulation.ts'

/**
 * The read step every simulation read goes through: turns the simulations
 * loaded from the repository into the served ones, in input order.
 *
 * Each simulation is migrated. A completed one gets its `computedResults`
 * decided between the aggregate of its rule evaluations and its stored column
 * (see `decideComputedResults`); an in-progress one keeps its stored column.
 *
 * Batched: one read loads the evaluations of every completed simulation, and
 * one more the computation statuses, only when some completed simulation has
 * no evaluation. Those are logged in one summary warning per batch; each
 * differing leaf gets its own warning. In-progress simulations are not logged.
 */
export function createReadSimulations({ logger }: { logger: Logger }) {
  return async function readSimulations(
    loaded: Simulation[]
  ): Promise<Simulation[]> {
    const simulations = loaded.map(migrateSimulationIfNeeded)
    const completed = simulations.filter(isSimulationCompleted)
    if (completed.length === 0) return simulations

    const scopedLogger = logger.child({
      scope: 'core.service.readSimulations',
    })

    // Load
    const evaluationsBySimulation = Map.groupBy(
      await findRuleEvaluationsBySimulations(completed.map(({ id }) => id)),
      ({ simulationId }) => simulationId
    )
    const withoutEvaluations = completed.filter(
      ({ id }) => !evaluationsBySimulation.has(id)
    )
    const statusBySimulation = new Map(
      withoutEvaluations.length > 0
        ? (
            await findSimulationComputationsBySimulations(
              withoutEvaluations.map(({ id }) => id)
            )
          ).map(({ simulationId, status }) => [simulationId, status])
        : []
    )

    // Decide
    const read = simulations.map((simulation) => {
      if (!isSimulationCompleted(simulation)) return { simulation, diffs: [] }
      const { value, diffs } = decideComputedResults(
        evaluationsBySimulation.get(simulation.id) ?? [],
        simulation.computedResults
      )
      return { simulation: { ...simulation, computedResults: value }, diffs }
    })

    // Log
    if (withoutEvaluations.length > 0) {
      scopedLogger.warn(
        'Completed simulations have no rule evaluations, falling back to the stored computedResults',
        {
          simulations: withoutEvaluations.map(({ id }) => ({
            simulationId: id,
            computationStatus: statusBySimulation.get(id) ?? null,
          })),
        }
      )
    }
    for (const { simulation, diffs } of read) {
      for (const { path, aggregatedValue, storedValue } of diffs) {
        scopedLogger.warn(
          'Aggregated rule evaluations differ from the stored computedResults, keeping the stored column',
          { simulationId: simulation.id, path, aggregatedValue, storedValue }
        )
      }
    }

    return read.map(({ simulation }) => simulation)
  }
}
