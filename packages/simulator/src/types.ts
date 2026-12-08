import type {
  DottedName,
  Metrics,
  NGCRuleNode,
} from '@incubateur-ademe/nosgestesclimat'
import type PublicodesEngine from 'publicodes'
import type {
  EvaluatedNode,
  NodeKind,
  PublicodesExpression,
  ParsedRules as PublicodesParsedRules,
  Situation as PublicodesSituation,
} from 'publicodes'

export type Entries<T> = [keyof T, T[keyof T]][]

export type Metric = Metrics

export const CARBONE: Metric = 'carbone'

export type Situation = PublicodesSituation<DottedName>

export type ParsedRules = PublicodesParsedRules<DottedName>

export type Engine = PublicodesEngine<DottedName>

export type MissingVariables = Record<DottedName, number>

export type PublicodesValue = string | number | boolean

export type SafeEvaluate = <T extends PublicodesValue = PublicodesValue>(
  rule: PublicodesExpression,
  metric?: Metric
) => EvaluatedNode<NodeKind, T> | null

/** What the reads and writes need from the loaded model. Internal. */
export interface Model {
  engine: Engine
  evaluate: SafeEvaluate
  getRule: (rule: DottedName) => NGCRuleNode | undefined
  parsedRules: ParsedRules | undefined
  everyNotifications: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
  rawMissingVariables: MissingVariables
}
