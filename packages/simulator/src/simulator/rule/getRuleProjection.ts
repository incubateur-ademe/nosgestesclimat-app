import type {
  DottedName,
  NGCRuleNode,
  NodeValue,
} from '@incubateur-ademe/nosgestesclimat'
import type { EvaluatedNode, NodeKind } from 'publicodes'
import { utils } from 'publicodes'
import type { SimulatorModel } from '../../model/createModel.ts'
import { toNumericValue } from '../../model/safeEvaluate.ts'
import { CARBONE, type Metric, type PublicodesValue } from '../../types.ts'
import { getRuleContent } from './getRuleContent.ts'

interface Props {
  model: SimulatorModel
  dottedName: DottedName
  metric?: Metric
}

/** Project static metadata and evaluated value from an already-fetched rule and evaluation. */
export function buildRuleProjection<
  T extends PublicodesValue = PublicodesValue,
>(
  dottedName: DottedName,
  rule: NGCRuleNode | undefined,
  evaluation: EvaluatedNode<NodeKind, T> | null
) {
  const parent = utils.ruleParent(dottedName) as DottedName
  const content = getRuleContent({ dottedName, rule })
  const value = evaluation?.nodeValue as NodeValue
  const numericValue = toNumericValue(evaluation?.nodeValue)

  return {
    ...content,
    parent,
    value,
    numericValue,
  }
}

/** Static metadata and evaluated value for one rule. */
export function getRuleProjection<T extends PublicodesValue = PublicodesValue>({
  model,
  dottedName,
  metric = CARBONE,
}: Props) {
  return buildRuleProjection(
    dottedName,
    model.getRule(dottedName),
    model.evaluate<T>(dottedName, metric)
  )
}

export type RuleProjection = ReturnType<typeof getRuleProjection>
