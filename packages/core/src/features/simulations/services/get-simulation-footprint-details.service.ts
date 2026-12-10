import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import type { FindImpactCo2Values } from '../../impact-co2/client.ts'
import type { Logger } from '../../logger/index.ts'
import type { RuleEvaluation } from '../../models/types/rule-evaluation.ts'
import { findFootprintSources } from '../repository/footprint-sources.repository.ts'
import { findCarbonRuleEvaluationsByUserSimulation } from '../repository/rule-evaluations.repository.ts'
import type {
  FootprintSource,
  FootprintSources,
} from '../types/footprint-source.ts'

const TOTAL_RULE = 'bilan' satisfies DottedName

export interface GetSimulationFootprintDetailsDeps {
  logger: Logger
  /** The site injects a cached reader: Impact CO₂ values change rarely. */
  findImpactCo2Values: FindImpactCo2Values
}

export type GetSimulationFootprintDetails = ReturnType<
  typeof createGetSimulationFootprintDetails
>

export function createGetSimulationFootprintDetails(
  deps: GetSimulationFootprintDetailsDeps
) {
  /** The simulation's footprint details, read only when it belongs to `userId`. */
  return async function getSimulationFootprintDetails({
    simulationId,
    userId,
    locale,
  }: {
    simulationId: string
    userId: string
    locale: ISOSupportedLanguage
  }): Promise<FootprintSources | null> {
    const catalogue = await findFootprintSources(locale)
    const evaluations = await findCarbonRuleEvaluationsByUserSimulation({
      simulationId,
      userId,
      names: [...catalogue.map(({ ruleName }) => ruleName), TOTAL_RULE],
    })

    return toFootprintSources(catalogue, evaluations, {
      logger: deps.logger.child({
        scope: 'core.service.getSimulationFootprintDetails',
        simulationId,
      }),
    })
  }
}

/**
 * `null` without a `bilan` or any source evaluation: evaluations are written
 * atomically, so none means the computation did not run. A source without an
 * evaluation is a rule the simulation's model lacks: left out, and logged as
 * an error whenever evaluations exist.
 */
const toFootprintSources = (
  catalogue: FootprintSource[],
  evaluations: RuleEvaluation[],
  { logger }: { logger: Logger }
): FootprintSources | null => {
  const valueByRuleName = new Map(
    evaluations.map((evaluation) => [evaluation.name, valueOf(evaluation)])
  )
  if (evaluations.length > 0) {
    for (const source of catalogue) {
      if (!valueByRuleName.has(source.ruleName)) {
        logger.error(
          new Error(
            `No rule evaluation for the footprint source rule ${source.ruleName}`
          ),
          { ruleName: source.ruleName }
        )
      }
    }
  }

  const total = evaluations.find(({ name }) => name === TOTAL_RULE)
  if (!total) return null

  const sources = catalogue.flatMap((source) => {
    const value = valueByRuleName.get(source.ruleName)
    return value === undefined ? [] : [{ source, value }]
  })
  if (sources.length === 0) return null

  return {
    total: valueOf(total),
    sources: sources.filter(isDisplayed).sort((a, b) => b.value - a.value),
  }
}

/** `always` sources are listed even at 0, `positive` ones only above 0. */
const isDisplayed = ({
  source,
  value,
}: {
  source: FootprintSource
  value: number
}): boolean => {
  switch (source.display) {
    case 'always':
      return true
    case 'positive':
      return value > 0
    default:
      return source.display satisfies never
  }
}

/** In kg CO2e: not applicable, not defined and non-numeric values count as 0. */
const valueOf = (evaluation: RuleEvaluation): number =>
  evaluation.applicable === true && typeof evaluation.value === 'number'
    ? evaluation.value
    : 0
