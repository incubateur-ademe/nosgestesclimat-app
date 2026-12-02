import type {
  DottedName,
  NGCRuleNode,
  Suggestions,
} from '@incubateur-ademe/nosgestesclimat'
import { DEFAULT_PLAFOND, DEFAULT_PLANCHER } from './bounds.ts'
import getNamespace from './getNamespace.ts'

interface Props {
  dottedName: DottedName
  rule: NGCRuleNode | undefined
}

export default function getRuleContent({ dottedName, rule }: Props) {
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

  const plancher = ((): number => {
    // By default, the plancher is 0
    const plancherValue = rule?.rawNode.plancher

    // TODO: Deal with the case where the plancher needs to be evaluated.
    if (typeof plancherValue === 'string') {
      return DEFAULT_PLANCHER
    }

    return plancherValue ?? DEFAULT_PLANCHER
  })()

  const plafond = ((): number => {
    // By default, the plafond is 1 000 000
    const plafondValue = rule?.rawNode.plafond

    // TODO: Deal with the case where the plafond needs to be evaluated.
    if (typeof plafondValue === 'string') {
      return DEFAULT_PLAFOND
    }
    return plafondValue ?? DEFAULT_PLAFOND
  })()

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
    abbreviatedTitle,
    label,
    description,
    icons,
    unit,
    isInactive,
    suggestions,
    plancher,
    plafond,
    warning,
  }
}
