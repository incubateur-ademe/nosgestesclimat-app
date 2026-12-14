import type {
  DottedName,
  NGCRuleNode,
  NGCRules,
} from '@incubateur-ademe/nosgestesclimat'
import type { EvaluatedNode, NodeKind, PublicodesExpression } from 'publicodes'
import Engine from 'publicodes'
import type { Logger } from '../logger.ts'
import {
  CARBONE,
  type Metric,
  type MissingVariables,
  type ParsedRules,
  type PublicodesValue,
  type SafeEvaluate,
  type Situation,
} from '../types.ts'
import { orderedCategories } from './categories.ts'
import { getRuleMetadata, type Rule } from './getRule.ts'
import { getSubcategories } from './getSubcategories.ts'
import { indexRules } from './indexRules.ts'
import { safeEvaluate } from './safeEvaluate.ts'
import { safeGetRule } from './safeGetRule.ts'

export interface ModelOptions {
  rules: Partial<NGCRules>
  root?: DottedName
  logger: Logger
}

/** Compiled rules model and engine wrappers, reusable across state updates. */
export interface SimulatorModel {
  root: DottedName
  engine: Engine<DottedName>
  evaluate: SafeEvaluate
  getRule: (rule: DottedName) => Rule
  hasRule: (rule: DottedName) => boolean
  setSituation: (situation: Situation) => void
  parsedRules: ParsedRules | undefined
  everyQuestions: DottedName[]
  everyNotifications: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
  rawMissingVariables: MissingVariables
  subcategories: DottedName[]
}

/** Compile Publicodes rules and static indexes once; reusable across state updates. */
export function createModel({
  rules,
  root = 'bilan',
  logger,
}: ModelOptions): SimulatorModel {
  const engine = new Engine<DottedName>(rules, {
    logger: {
      log: (msg) => logger.debug(msg, { scope: 'simulator.engine' }),
      warn: (msg) => logger.debug(msg, { scope: 'simulator.engine' }),
      error: (msg) =>
        msg.includes('Erreur lors de la mise à jour de la situation')
          ? logger.warn(msg, { scope: 'simulator.engine' })
          : logger.debug(msg, { scope: 'simulator.engine' }),
    },
    strict: {
      situation: false,
      noOrphanRule: false,
      checkPossibleValues: false,
      noCycleRuntime: false,
    },
    warn: { cyclicReferences: false, situationIssues: false },
  })

  const evaluate = <T extends PublicodesValue = PublicodesValue>(
    expr: PublicodesExpression,
    metric: Metric = CARBONE
  ) =>
    safeEvaluate(
      metric === CARBONE
        ? expr
        : { valeur: expr, contexte: { métrique: `'${metric}'` } },
      engine,
      logger
    ) as EvaluatedNode<NodeKind, T> | null

  const getRuleNode = (rule: DottedName): NGCRuleNode | undefined =>
    safeGetRule(rule, engine, logger) ?? undefined

  // Empty situation: the index lists every question, not only those still missing.
  const index = indexRules({
    engine: engine.shallowCopy().setSituation({}),
    root,
  })
  const subcategories = getSubcategories({
    categories: orderedCategories,
    everyRules: index.everyRules,
    parsedRules: index.parsedRules,
    safeGetRule: getRuleNode,
    logger,
  })

  const getRule = (rule: DottedName): Rule =>
    getRuleMetadata(
      rule,
      getRuleNode(rule),
      index.everyMosaicChildrenWithParent
    )

  const hasRule = (rule: DottedName): boolean => getRuleNode(rule) !== undefined

  let currentSituation: Situation | undefined

  const setSituation = (situation: Situation) => {
    if (situation === currentSituation) return
    engine.setSituation(situation)
    currentSituation = situation
  }

  return {
    root,
    engine,
    evaluate,
    getRule,
    hasRule,
    setSituation,
    parsedRules: index.parsedRules,
    everyQuestions: index.everyQuestions,
    everyNotifications: index.everyNotifications,
    everyMosaicChildrenWithParent: index.everyMosaicChildrenWithParent,
    rawMissingVariables: index.rawMissingVariables,
    subcategories,
  }
}
