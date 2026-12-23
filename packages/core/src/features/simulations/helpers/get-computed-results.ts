import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { getSomme } from '@nosgestesclimat/simulator'
import type Engine from 'publicodes'
import { utils } from 'publicodes'
import {
  COMPUTED_RESULTS_METRICS,
  type ComputedResults,
  type ComputedResultsMetric,
} from '../validators/computed-results.schema.ts'

/**
 * TODO: this is a duplicate of site code, refactor apps and server fixtures to use these functions.
 **/

const ROOT_DOTTED_NAME = 'bilan' as DottedName

const valueForMetric = ({
  engine,
  ruleName,
  metric,
}: {
  engine: Engine
  ruleName: DottedName
  metric: ComputedResultsMetric
}): number => {
  // The `{ valeur, contexte }` form triggers a publicodes 1.10.4 bug on rules
  // with nested contexts and self-reference, evaluated cold. The default
  // (carbon) metric needs no context — the model defaults to `'carbone'` — so
  // it is evaluated as a plain string.
  const value =
    metric === 'eau'
      ? engine.evaluate({
          valeur: ruleName,
          contexte: { métrique: "'eau'" },
        }).nodeValue
      : engine.evaluate(ruleName).nodeValue

  return typeof value === 'number' ? value : 0
}

export const getComputedResults = (
  engine: Engine<DottedName> | undefined
): ComputedResults => {
  if (!engine) {
    throw new Error('Engine is not defined')
  }

  const parsedRules = engine.getParsedRules()

  const categories =
    getSomme(engine.getRule(ROOT_DOTTED_NAME)?.rawNode) ?? ([] as DottedName[])

  const subcategories = categories.flatMap((category) =>
    (getSomme(engine.getRule(category)?.rawNode) ?? []).map(
      (partialName) =>
        utils.disambiguateReference(
          parsedRules,
          category,
          partialName
        ) as DottedName
    )
  )

  return Object.fromEntries(
    COMPUTED_RESULTS_METRICS.map((metric) => [
      metric,
      {
        bilan: valueForMetric({ engine, ruleName: ROOT_DOTTED_NAME, metric }),
        categories: Object.fromEntries(
          categories.map((category) => [
            category,
            valueForMetric({ engine, ruleName: category, metric }),
          ])
        ),
        subcategories: Object.fromEntries(
          subcategories.map((subcategory) => [
            subcategory,
            valueForMetric({ engine, ruleName: subcategory, metric }),
          ])
        ),
      },
    ])
  ) as ComputedResults
}
