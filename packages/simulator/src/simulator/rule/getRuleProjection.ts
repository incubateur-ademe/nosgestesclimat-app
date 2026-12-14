import type { DottedName, NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import type { SimulatorModel } from '../../model/createModel.ts'
import { getRuleContent } from './getRuleContent.ts'

interface Props {
  model: SimulatorModel
  dottedName: DottedName
}

/** Project static metadata from an already-fetched rule. */
export function buildRuleProjection(
  dottedName: DottedName,
  rule: NGCRuleNode | undefined
) {
  const parent = utils.ruleParent(dottedName) as DottedName
  const content = getRuleContent({ dottedName, rule })

  return {
    ...content,
    parent,
  }
}

/** Static metadata for one rule. */
export function getRuleProjection({ model, dottedName }: Props) {
  return buildRuleProjection(dottedName, model.getRule(dottedName))
}

export type RuleProjection = ReturnType<typeof getRuleProjection>
