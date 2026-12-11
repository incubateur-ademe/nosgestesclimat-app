import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Result } from '../../../lib/result.ts'
import { toApplicableActionsByImpact } from '../../actions/helpers/applicable-actions.ts'
import { findAllVisiblePersonalizedActions } from '../../actions/repositories/actions.repository.ts'
import type { PersonalizedAction } from '../../actions/types/action.ts'
import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import type { ImpactCo2Slug } from '../../impact-co2/data/slugs.ts'
import type { ImpactCo2RequestFailedError } from '../../impact-co2/errors.ts'
import type { Logger } from '../../logger/index.ts'
import type { RuleEvaluation } from '../../models/types/rule-evaluation.ts'
import { findFootprintSources } from '../repository/footprint-sources.repository.ts'
import { findCarbonRuleEvaluationsByUserSimulation } from '../repository/rule-evaluations.repository.ts'
import type {
  FootprintSourceDefinition,
  FootprintSourceEquivalenceDefinition,
} from '../types/footprint-source-definition.ts'
import type {
  FootprintSource,
  FootprintSourceEquivalence,
  FootprintSources,
} from '../types/footprint-source.ts'

const TOTAL_RULE = 'bilan' satisfies DottedName

/**
 * Reads the ecv (kg CO₂e per unit) of each requested slug, keyed by slug.
 * The site injects a cached reader: Impact CO₂ values change rarely.
 */
export type FindImpactCo2Values = (
  slugs: readonly ImpactCo2Slug[]
) => Promise<
  Result<Partial<Record<ImpactCo2Slug, number>>, ImpactCo2RequestFailedError>
>

export interface GetSimulationFootprintDetailsDeps {
  logger: Logger
  findImpactCo2Values: FindImpactCo2Values
}

export type GetSimulationFootprintDetails = ReturnType<
  typeof createGetSimulationFootprintDetails
>

export function createGetSimulationFootprintDetails(
  deps: GetSimulationFootprintDetailsDeps
) {
  /**
   * The simulation's footprint details, read only when it belongs to `userId`.
   *
   * `null` without a `bilan` or any source evaluation: evaluations are written
   * atomically, so none means the computation did not run. A source without an
   * evaluation is a rule the simulation's model lacks: left out, and logged as
   * an error whenever evaluations exist.
   */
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
    // Assessments are committed before rule evaluations: a simulation with
    // evaluations has all its assessments.
    const [evaluations, actions] = await Promise.all([
      findCarbonRuleEvaluationsByUserSimulation({
        simulationId,
        userId,
        names: [...catalogue.map(({ ruleName }) => ruleName), TOTAL_RULE],
      }),
      findAllVisiblePersonalizedActions({
        simulationId,
        userId,
        locale,
        fallbackToDefaultLocale: true,
      }),
    ])

    const logger = deps.logger.child({
      scope: 'core.service.getSimulationFootprintDetails',
      simulationId,
    })

    const valueByRuleName = new Map(
      evaluations.map((evaluation) => [evaluation.name, valueOf(evaluation)])
    )
    if (evaluations.length > 0) {
      logMissingEvaluations(catalogue, valueByRuleName, { logger })
    }

    const total = valueByRuleName.get(TOTAL_RULE)
    const hasSourceEvaluation = catalogue.some(({ ruleName }) =>
      valueByRuleName.has(ruleName)
    )
    if (total === undefined || !hasSourceEvaluation) return null

    const impactCo2Values = await findCatalogueImpactCo2Values(catalogue, {
      findImpactCo2Values: deps.findImpactCo2Values,
      logger,
    })
    const applicableActions = toApplicableActionsByImpact(actions)

    const sources = catalogue.flatMap((definition) => {
      const value = valueByRuleName.get(definition.ruleName)
      if (value === undefined || !isDisplayed(definition, value)) return []
      return [
        {
          source: toFootprintSource(definition),
          value,
          ...toSolutions(definition, applicableActions),
          equivalence: toEquivalence(definition, impactCo2Values, { logger }),
        },
      ]
    })

    return { total, sources: sources.sort((a, b) => b.value - a.value) }
  }
}

const logMissingEvaluations = (
  catalogue: FootprintSourceDefinition[],
  valueByRuleName: Map<string, number>,
  { logger }: { logger: Logger }
) => {
  for (const { ruleName } of catalogue) {
    if (!valueByRuleName.has(ruleName)) {
      logger.error(
        new Error(
          `No rule evaluation for the footprint source rule ${ruleName}`
        ),
        { ruleName }
      )
    }
  }
}

/** `always` sources are listed even at 0, `positive` ones only above 0. */
const isDisplayed = (
  { display }: FootprintSourceDefinition,
  value: number
): boolean => {
  switch (display) {
    case 'always':
      return true
    case 'positive':
      return value > 0
    default:
      return display satisfies never
  }
}

/** In kg CO2e: not applicable, not defined and non-numeric values count as 0. */
const valueOf = (evaluation: RuleEvaluation): number =>
  evaluation.applicable === true && typeof evaluation.value === 'number'
    ? evaluation.value
    : 0

/** Leaves out what the source is valued with: the site gets the results. */
const toFootprintSource = ({
  impact: { title, text },
  solutions: { title: solutionsTitle, intro },
  ...source
}: FootprintSourceDefinition): FootprintSource => ({
  ...source,
  impact: { title, text },
  solutions: { title: solutionsTitle, intro },
})

/**
 * The source's linked actions among the applicable ones, in their order, and
 * the intro text they call for.
 */
const toSolutions = (
  { solutions: { intro, linkedActionRuleIds } }: FootprintSourceDefinition,
  applicableActions: PersonalizedAction[]
): { actions: PersonalizedAction[]; introText: string } => {
  const linkedRuleIds = new Set(linkedActionRuleIds)
  const actions = applicableActions.filter(({ ruleId }) =>
    linkedRuleIds.has(ruleId)
  )

  const introText = actions.some(({ targeted }) => targeted)
    ? intro.targeted
    : actions.length > 0
      ? intro.everyone
      : intro.none

  return { actions, introText }
}

/**
 * Values every slug of the catalogue in one read, whichever sources are
 * shown, so that every simulation shares the site's cached read. The answer
 * is a slug → kg CO₂e record, leaving out the slugs the API lacks. `null`,
 * and logged, when Impact CO₂ can't be read.
 */
const findCatalogueImpactCo2Values = async (
  catalogue: FootprintSourceDefinition[],
  {
    findImpactCo2Values,
    logger,
  }: { findImpactCo2Values: FindImpactCo2Values; logger: Logger }
): Promise<Partial<Record<ImpactCo2Slug, number>> | null> => {
  const slugs = new Set(
    catalogue.flatMap(({ impact: { equivalence } }) =>
      equivalence ? slugsOf(equivalence) : []
    )
  )
  const result = await findImpactCo2Values([...slugs])
  if (!result.success) {
    logger.error(result.error)
    return null
  }
  return result.data
}

const slugsOf = ({
  reference,
  equivalents,
}: FootprintSourceEquivalenceDefinition): ImpactCo2Slug[] => [
  reference.impactCo2Slug,
  ...equivalents.map(({ impactCo2Slug }) => impactCo2Slug),
]

/**
 * `null` without a definition or Impact CO₂ values, and when a slug has no
 * usable value: logged, so that the rest of the source still shows.
 */
const toEquivalence = (
  { id, impact: { equivalence } }: FootprintSourceDefinition,
  impactCo2Values: Partial<Record<ImpactCo2Slug, number>> | null,
  { logger }: { logger: Logger }
): FootprintSourceEquivalence | null => {
  if (!equivalence || !impactCo2Values) return null

  const missingSlug = slugsOf(equivalence).find(
    (slug) => !((impactCo2Values[slug] ?? 0) > 0)
  )
  if (missingSlug) {
    logger.error(
      new Error(`No Impact CO₂ value for the equivalence slug ${missingSlug}`),
      { footprintSourceId: id, impactCo2Slug: missingSlug }
    )
    return null
  }

  const kgCo2ePerUnit = (slug: ImpactCo2Slug) => impactCo2Values[slug] ?? 0
  const { reference, equivalents } = equivalence
  const footprintInKg =
    kgCo2ePerUnit(reference.impactCo2Slug) * reference.quantity
  const [first, second] = equivalents.map((equivalent) => ({
    ...equivalent,
    count: footprintInKg / kgCo2ePerUnit(equivalent.impactCo2Slug),
  }))

  return {
    reference: { ...reference, footprintInKg },
    equivalents: [first, second],
  }
}
