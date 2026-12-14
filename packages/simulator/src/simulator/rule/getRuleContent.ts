import type {
  DottedName,
  NGCRuleNode,
  Suggestions,
} from '@incubateur-ademe/nosgestesclimat'
import { toTestCategory, type TestCategory } from '../../model/categories.ts'
import { getNamespace } from '../../model/getNamespace.ts'

interface Props {
  dottedName: DottedName
  rule: NGCRuleNode | undefined
}

export function getRawSuggestions(
  rule: NGCRuleNode | undefined
): Suggestions | undefined {
  return (rule?.rawNode.mosaique?.suggestions ?? rule?.rawNode.suggestions) as
    Suggestions | undefined
}

export function getRuleContent({ dottedName, rule }: Props) {
  const category = ((): TestCategory | null => {
    const namespace = getNamespace(dottedName)
    // This is only used by "ui . organisations" rules. For them, we need to extract the category from the dottedName (ui . organisations . [category])
    if (namespace === 'ui') {
      return toTestCategory(dottedName.split(' . ')[3])
    }
    return toTestCategory(namespace)
  })()

  const title: string | undefined = rule?.title
  const abbreviatedTitle: string | undefined = rule?.rawNode.abréviation
  const description: string | undefined = rule?.rawNode.description
  const icons: string | undefined = rule?.rawNode['icônes']
  const unit: string | undefined = rule?.rawNode['unité']
  const isInactive: boolean = rule?.rawNode.inactif === 'oui'

  return {
    /** The rule's category; for `ui . organisations`, the segment after it. */
    category,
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
