import _logger from '@/logger/logger.browser'
import type {
  DottedName,
  NGCRuleNode,
  NGCRulesNodes,
} from '@incubateur-ademe/nosgestesclimat'
import { getSubcategories, orderedCategories } from '@nosgestesclimat/simulator'
import { useMemo } from 'react'

const logger = _logger.child({ scope: 'site.engine.getSubcategories' })

interface Props {
  parsedRules?: NGCRulesNodes
  everyRules: DottedName[]
  safeGetRule?: (rule: DottedName) => NGCRuleNode | undefined
}

export function useCategories({ parsedRules, everyRules, safeGetRule }: Props) {
  const categories = orderedCategories

  const subcategories = useMemo<DottedName[]>(() => {
    return getSubcategories({
      categories,
      everyRules,
      parsedRules,
      safeGetRule,
      logger,
    })
  }, [categories, safeGetRule, everyRules, parsedRules])

  return { categories, subcategories }
}
