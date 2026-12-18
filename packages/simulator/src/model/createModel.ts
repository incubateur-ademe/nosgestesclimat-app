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
import { getRule, type Rule } from './getRule.ts'
import { getSubcategories } from './getSubcategories.ts'
import { indexRules } from './indexRules.ts'
import { safeEvaluate } from './safeEvaluate.ts'
import { safeGetRule } from './safeGetRule.ts'

export interface ModelOptions {
  rules: Partial<NGCRules>
  roots?: readonly DottedName[]
  logger: Logger
}

const DEFAULT_ROOTS: readonly DottedName[] = ['bilan']

/** Compiled rules model and engine wrappers, reusable across state updates. */
export interface SimulatorModel {
  /** Root rules the simulation evaluates. */
  roots: readonly DottedName[]
  /** Publicodes engine holding the model's current situation. */
  engine: Engine<DottedName>
  /** Evaluate an expression against the current situation, for the given metric (carbone by default). */
  evaluate: SafeEvaluate
  /** Static metadata for one rule, without evaluating it. */
  getRule: (rule: DottedName) => Rule
  /** Whether the compiled rules contain a rule. */
  hasRule: (rule: DottedName) => boolean
  /** Replace the engine situation; no-op when passing the current situation. */
  setSituation: (situation: Situation) => void
  /** Parsed Publicodes rules. */
  parsedRules: ParsedRules | undefined
  /** Every question rule in the model. */
  everyQuestions: DottedName[]
  /** Every notification rule in the model. */
  everyNotifications: DottedName[]
  /** Mosaic parents with their ordered child rules. */
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
  /** Missing variables of unconditional question rules on an empty situation. */
  rawMissingVariables: MissingVariables
  /** Subcategory rules derived from the ordered categories. */
  subcategories: DottedName[]
}

/**
 * Compile a Publicodes rule set and index the rules the simulator reads.
 *
 * @param options.rules - Publicodes rules to compile.
 * @param options.roots - Root rules the simulation evaluates. Defaults to `['bilan']`.
 * @param options.logger - Sink for Publicodes compilation and evaluation logs.
 */
export function createModel(options: ModelOptions): SimulatorModel {
  const { rules, roots = DEFAULT_ROOTS, logger } = options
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
    roots,
  })
  const subcategories = getSubcategories({
    categories: orderedCategories,
    everyRules: index.everyRules,
    parsedRules: index.parsedRules,
    safeGetRule: getRuleNode,
    logger,
  })

  const hasRule = (rule: DottedName): boolean => getRuleNode(rule) !== undefined

  let currentSituation: Situation | undefined

  const setSituation = (situation: Situation) => {
    if (situation === currentSituation) return
    engine.setSituation(situation)
    currentSituation = situation
  }

  return {
    roots,
    engine,
    evaluate,
    getRule: (rule: DottedName): Rule =>
      getRule(rule, getRuleNode(rule), index.everyMosaicChildrenWithParent),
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
