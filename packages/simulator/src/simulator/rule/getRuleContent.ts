import type {
  DottedName,
  NGCRuleNode,
  Suggestions,
} from '@incubateur-ademe/nosgestesclimat'
import { toTestCategory, type TestCategory } from '../../model/categories.ts'
import { getNamespace } from '../../model/getNamespace.ts'
import { getRuleBounds } from './bounds.ts'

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

  const label: string | undefined = rule?.rawNode.question
  const description: string | undefined = rule?.rawNode.description
  const icons: string | undefined = rule?.rawNode['icônes']
  const unit: string | undefined = rule?.rawNode['unité']

  const { floor, ceiling } = getRuleBounds(rule)

  const warning: string | undefined = rule?.rawNode.avertissement

  const isInactive: boolean = rule?.rawNode.inactif === 'oui'

  const rawSuggestions = getRawSuggestions(rule)
  const suggestions = rawSuggestions
    ? Object.keys(rawSuggestions).map((key) => ({
        label: key,
        value: rawSuggestions[key],
      }))
    : []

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
    floor,
    /** Maximum value (`rawNode.plafond`, default 1e6). */
    ceiling,
    /** `rawNode.avertissement`: shown when the value is out of bounds. */
    warning,
  }
}
