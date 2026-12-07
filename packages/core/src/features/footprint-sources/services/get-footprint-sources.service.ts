import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import type { RuleEvaluation } from '../../models/types/rule-evaluation.ts'
import { findCarbonRuleEvaluationsByUserSimulation } from '../../simulations/repository/rule-evaluations.repository.ts'
import { findFootprintSources } from '../repositories/footprint-sources.repository.ts'
import type {
  FootprintSource,
  FootprintSources,
} from '../types/footprint-source.ts'

const TOTAL_RULE = 'bilan'

/** In kg CO2e: not applicable, not defined and non-numeric values count as 0. */
const valueOf = (evaluation: RuleEvaluation): number =>
  evaluation.applicable === true && typeof evaluation.value === 'number'
    ? evaluation.value
    : 0

/**
 * `null` without a `bilan` or any source evaluation: evaluations are written
 * atomically, so none means the computation did not run. A source without an
 * evaluation is a rule the simulation's model lacks, and is left out.
 */
const toFootprintSources = (
  catalogue: FootprintSource[],
  evaluations: RuleEvaluation[]
): FootprintSources => {
  const total = evaluations.find(({ name }) => name === TOTAL_RULE)
  if (!total) return null

  const valueByRuleName = new Map(
    evaluations.map((evaluation) => [evaluation.name, valueOf(evaluation)])
  )
  const sources = catalogue.flatMap((source) => {
    const value = valueByRuleName.get(source.ruleName)
    return value === undefined ? [] : [{ source, value }]
  })
  if (sources.length === 0) return null

  return {
    total: valueOf(total),
    sources: sources
      .filter(({ source, value }) => source.display === 'always' || value > 0)
      .sort((a, b) => b.value - a.value),
  }
}

/** The simulation's footprint sources, read only when it belongs to `userId`. */
export const getFootprintSources = async ({
  simulationId,
  userId,
  locale,
}: {
  simulationId: string
  userId: string
  locale: ISOSupportedLanguage
}): Promise<FootprintSources> => {
  const catalogue = await findFootprintSources(locale)
  const evaluations = await findCarbonRuleEvaluationsByUserSimulation({
    simulationId,
    userId,
    names: [...catalogue.map(({ ruleName }) => ruleName), TOTAL_RULE],
  })

  return toFootprintSources(catalogue, evaluations)
}
