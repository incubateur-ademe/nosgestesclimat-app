import type { DottedName, NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import { toTestCategory, type TestCategory } from './categories.ts'
import { getNamespace } from './getNamespace.ts'

/** Project static metadata for one rule from its compiled Publicodes node. */
export function getRuleMetadata(
  dottedName: DottedName,
  rule: NGCRuleNode | undefined
) {
  const category = ((): TestCategory | null => {
    const namespace = getNamespace(dottedName)
    // This is only used by "ui . organisations" rules. For them, we need to extract the category from the dottedName (ui . organisations . [category])
    if (namespace === 'ui') {
      return toTestCategory(dottedName.split(' . ')[3])
    }
    return toTestCategory(namespace)
  })()

  const parent = utils.ruleParent(dottedName) as DottedName
  const title: string | undefined = rule?.title
  const abbreviatedTitle: string | undefined = rule?.rawNode.abréviation
  const description: string | undefined = rule?.rawNode.description
  const icons: string | undefined = rule?.rawNode['icônes']
  const unit: string | undefined = rule?.rawNode['unité']
  const isInactive: boolean = rule?.rawNode.inactif === 'oui'

  return {
    /** The rule's category; for `ui . organisations`, the segment after it. */
    category,
    parent,
    title,
    /** `rawNode.abréviation`. */
    abbreviatedTitle,
    description,
    /** `rawNode.icônes`. */
    icons,
    /** `rawNode.unité`. */
    unit,
    /** `rawNode.inactif === 'oui'`: the rule is not yet active. */
    isInactive,
  }
}

export type RuleMetadata = ReturnType<typeof getRuleMetadata>
