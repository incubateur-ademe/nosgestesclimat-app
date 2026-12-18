import type {
  DottedName,
  MosaiqueNode,
  NGCRuleNode,
  Suggestions,
} from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import {
  getQuestionCategory,
  toTestCategory,
  type TestCategory,
} from './categories.ts'
import { getNamespace } from './getNamespace.ts'

const DEFAULT_FLOOR = 0
const DEFAULT_CEILING = 1_000_000

export interface Suggestion {
  label: string
  value: Suggestions[string]
}

export interface MosaicRule {
  type: MosaiqueNode['type']
  children: DottedName[]
  noneOption: MosaiqueNode['option aucun']
}

/** Read static metadata for one rule from its compiled Publicodes node. */
export function getRule(
  dottedName: DottedName,
  rule: NGCRuleNode | undefined,
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
) {
  const category = ((): TestCategory | null => {
    const namespace = getNamespace(dottedName)
    // This is only used by "ui . organisations" rules. For them, we need to extract the category from the dottedName (ui . organisations . [category])
    if (namespace === 'ui') {
      return toTestCategory(dottedName.split(' . ')[3])
    }
    return getQuestionCategory(dottedName)
  })()

  const parent = utils.ruleParent(dottedName) as DottedName
  const rawNode = rule?.rawNode
  const rawFloor = rawNode?.plancher
  const rawCeiling = rawNode?.plafond
  const rawSuggestions = (rawNode?.mosaique?.suggestions ??
    rawNode?.suggestions) as Suggestions | undefined
  const suggestions: Suggestion[] = rawSuggestions
    ? Object.keys(rawSuggestions).map((key) => ({
        label: key,
        value: rawSuggestions[key],
      }))
    : []
  const mosaicNode = rawNode?.mosaique
  const mosaic: MosaicRule | undefined = mosaicNode
    ? {
        type: mosaicNode.type,
        children: everyMosaicChildrenWithParent[dottedName] ?? [],
        noneOption: mosaicNode['option aucun'],
      }
    : undefined

  return {
    /** The rule's category; for `ui . organisations`, the segment after it. */
    category,
    parent,
    title: rule?.title as string | undefined,
    /** `rawNode.abréviation`. */
    abbreviatedTitle: rawNode?.abréviation as string | undefined,
    description: rawNode?.description as string | undefined,
    /** `rawNode.icônes`. */
    icons: rawNode?.['icônes'] as string | undefined,
    /** `rawNode.unité`. */
    unit: rawNode?.['unité'] as string | undefined,
    /** `rawNode.inactif === 'oui'`: the rule is not yet active. */
    isInactive: rawNode?.inactif === 'oui',
    /** `rawNode.question`: the question wording. */
    label: rawNode?.question as string | undefined,
    /** `rawNode.avertissement`: shown when the value is out of bounds. */
    warning: rawNode?.avertissement as string | undefined,
    /** Minimum value (`rawNode.plancher`, default 0). */
    floor: typeof rawFloor === 'number' ? rawFloor : DEFAULT_FLOOR,
    /** Maximum value (`rawNode.plafond`, default 1e6). */
    ceiling: typeof rawCeiling === 'number' ? rawCeiling : DEFAULT_CEILING,
    suggestions,
    hasChoices: Boolean(rawNode?.['une possibilité']),
    mosaic,
  }
}

export type Rule = ReturnType<typeof getRule>
