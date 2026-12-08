import type {
  DottedName,
  NGCRuleNode,
  NGCRulesNodes,
} from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import type { Logger } from '../logger.ts'
import { getSomme } from './getSomme.ts'

export function getSubcategories({
  categories,
  everyRules,
  parsedRules,
  safeGetRule,
  logger,
}: {
  categories: DottedName[]
  everyRules: DottedName[]
  parsedRules: NGCRulesNodes | undefined
  safeGetRule?: (rule: DottedName) => NGCRuleNode | undefined
  logger: Logger
}) {
  // No parsed rules means no engine — the server builds none (`useEngine`), so
  // every category would be reported as missing.
  if (!parsedRules) {
    return []
  }

  return categories.reduce(
    (accumulator: DottedName[], currentValue: DottedName) => {
      const subCat: DottedName[] = []

      const rule = safeGetRule?.(currentValue)
      if (!rule) {
        logger.warn('No rule found for the category', {
          dottedName: currentValue,
          scope: 'simulator.getSubcategories',
        })
        return accumulator
      }

      const sum = getSomme(rule.rawNode)
      if (!sum) {
        logger.warn('No [somme] found for the category', {
          dottedName: currentValue,
          scope: 'simulator.getSubcategories',
        })
        return accumulator
      }

      for (const rule of sum) {
        // The rule is a full rule, not a shorten one
        if (everyRules.includes(rule)) {
          subCat.push(rule)
        } else {
          subCat.push(
            utils.disambiguateReference(parsedRules || {}, currentValue, rule)
          )
        }
      }
      return [...accumulator, ...subCat]
    },
    [] as DottedName[]
  )
}
