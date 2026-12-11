import type {
  DottedName,
  NGCRuleNode,
  Suggestions,
} from '@incubateur-ademe/nosgestesclimat'
import { getRuleBounds } from './bounds.ts'
import { getNamespace } from './getNamespace.ts'

interface Props {
  dottedName: DottedName
  rule: NGCRuleNode | undefined
}

export function getRuleContent({ dottedName, rule }: Props) {
  const category = ((): DottedName => {
    const namespace = getNamespace(dottedName) ?? ''
    // This is only used by "ui . organisations" rules. For them, we need to extract the category from the dottedName (ui . organisations . [category])
    if (namespace === 'ui') {
      return dottedName.split(' . ')[3] as DottedName
    }
    return namespace as DottedName
  })()

  const title: string | undefined = rule?.title

  const abbreviatedTitle: string | undefined = rule?.rawNode.abréviation

  const label: string | undefined = rule?.rawNode.question
  const description: string | undefined = rule?.rawNode.description
  const icons: string | undefined = rule?.rawNode['icônes']
  const unit: string | undefined = rule?.rawNode['unité']

  const { plancher, plafond } = getRuleBounds(rule)

  const warning: string | undefined = rule?.rawNode.avertissement

  const isInactive: boolean = rule?.rawNode.inactif === 'oui'

  const suggestions = (() => {
    const suggestionsFolder = (rule?.rawNode.mosaique?.suggestions ||
      rule?.rawNode.suggestions) as Suggestions
    const suggestions = suggestionsFolder
      ? Object.keys(suggestionsFolder).map((key) => ({
          label: key,
          value: suggestionsFolder[key],
        }))
      : []

    return suggestions
  })()

  return {
    category,
    title,
    /** `rawNode.abréviation`. */
    abbreviatedTitle,
    /** `rawNode.question`: the question wording. */
    label,
    description,
    /** `rawNode.icônes`. */
    icons,
    /** `rawNode.unité`. */
    unit,
    /** `rawNode.inactif === 'oui'`: the rule is not yet active. */
    isInactive,
    suggestions,
    /** Minimum value (`rawNode.plancher`, default 0). */
    plancher,
    /** Maximum value (`rawNode.plafond`, default 1e6). */
    plafond,
    /** `rawNode.avertissement`: shown when the value is out of bounds. */
    warning,
  }
}
