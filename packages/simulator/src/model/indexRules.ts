import type { DottedName, NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import type {
  Engine,
  Entries,
  MissingVariables,
  ParsedRules,
} from '../types.ts'

interface Props {
  engine?: Engine
  roots: readonly DottedName[]
}

export function indexRules({ engine, roots }: Props) {
  const parsedRules = engine?.getParsedRules()

  const parsedRulesEntries = Object.entries(
    parsedRules || {}
  ) as Entries<ParsedRules>

  const everyRules = parsedRulesEntries.map((rule) => rule[0])

  const everyQuestions = parsedRulesEntries
    .filter((rule) => rule[1].rawNode.question)
    .map((question) => question[0])

  const everyNotifications = parsedRulesEntries
    .filter((rule) => rule[1].rawNode.type === 'notification')
    .map((question) => question[0])

  const everyMosaic: DottedName[] = parsedRulesEntries
    .filter((rule) => rule[1].rawNode.mosaique)
    .map((question) => question[0])

  const everyMosaicChildrenWithParent = everyMosaic.reduce<
    Record<DottedName, DottedName[]>
  >(
    (accumulator, mosaic) => {
      const mosaicRule = engine?.getRule(mosaic) as NGCRuleNode

      if (!mosaicRule.rawNode.mosaique) {
        return accumulator
      }
      const mosaicChildren = mosaicRule.rawNode.mosaique.options?.map(
        (option: string) => {
          return utils.disambiguateReference(parsedRules || {}, mosaic, option)
        }
      )
      accumulator[mosaic] = [...mosaicChildren]
      return accumulator
    },
    {} as Record<DottedName, DottedName[]>
  )

  const rawMissingMap = {} as MissingVariables
  for (const root of roots) {
    for (const [key, score] of Object.entries(
      engine?.evaluate(root)?.missingVariables ?? {}
    ) as Entries<MissingVariables>) {
      rawMissingMap[key] = (rawMissingMap[key] ?? 0) + score
    }
  }
  const MissingVariablesEntries = Object.entries(
    rawMissingMap
  ) as Entries<MissingVariables>

  // We only keep missing variables that are questions and have no condition
  const filteredMissingVariablesEntries = MissingVariablesEntries.filter(
    ([missingVariableKey]) => {
      return (
        everyQuestions.includes(missingVariableKey) &&
        parsedRules?.[missingVariableKey].explanation.valeur.rawNode?.[
          'applicable si'
        ] === undefined &&
        parsedRules?.[missingVariableKey].explanation.valeur.rawNode?.[
          'non applicable si'
        ] === undefined
      )
    }
  )

  const rawMissingVariables = Object.fromEntries(
    filteredMissingVariablesEntries
  ) as MissingVariables

  return {
    parsedRules,
    everyRules,
    everyQuestions,
    everyNotifications,
    everyMosaicChildrenWithParent,
    rawMissingVariables,
  }
}
