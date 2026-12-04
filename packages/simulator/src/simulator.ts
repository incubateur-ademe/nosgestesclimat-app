import type {
  DottedName,
  NGCRuleNode,
  NGCRules,
} from '@incubateur-ademe/nosgestesclimat'
import type { EvaluatedNode, NodeKind, PublicodesExpression } from 'publicodes'
import Engine from 'publicodes'
import { orderedCategories } from './categories.ts'
import { getRules } from './getRules.ts'
import { getSubcategories } from './getSubcategories.ts'
import type { Logger } from './logger.ts'
import { safeEvaluate } from './safeEvaluate.ts'
import { safeGetRule } from './safeGetRule.ts'
import type { Metric, PublicodesValue, Situation } from './types.ts'

export const CARBONE: Metric = 'carbone'

interface Options {
  rules: Partial<NGCRules>
  situation: Situation
  root?: DottedName
  logger: Logger
}

/** The model loaded once: the engine, its evaluations, and what the rules list. */
// The engine's own warnings go to the console; only a situation update failure is logged.
export function createSimulator({
  rules,
  situation,
  root = 'bilan',
  logger,
}: Options) {
  const engine = new Engine<DottedName>(rules, {
    logger: {
      log(msg) {
        console.log(`[publicodes:log] ${msg}`)
      },
      warn(msg) {
        console.warn(`[publicodes:warn] ${msg}`)
      },
      error(msg) {
        console.error(`[publicodes:error] ${msg}`)
        if (/[ Erreur lors de la mise à jour de la situation ]/.exec(msg)) {
          logger.warn(msg, { scope: 'simulator.engine' })
        }
      },
    },
    strict: {
      situation: false,
      noOrphanRule: false,
      checkPossibleValues: false,
      noCycleRuntime: false,
    },
    warn: { cyclicReferences: false, situationIssues: false },
  })
  engine.setSituation(situation)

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

  const getRule = (rule: DottedName): NGCRuleNode | undefined =>
    safeGetRule(rule, engine, logger) ?? undefined

  // Empty situation: the index lists every question, not only those still missing.
  const index = getRules({
    engine: engine.shallowCopy().setSituation({}),
    root,
  })
  const subcategories = getSubcategories({
    categories: orderedCategories,
    everyRules: index.everyRules,
    parsedRules: index.parsedRules,
    safeGetRule: getRule,
    logger,
  })

  return {
    rules,
    engine,
    evaluate,
    getRule,
    getValue: (rule: DottedName) => evaluate(rule)?.nodeValue,
    getNumericValue: (rule: DottedName, metric?: Metric) => {
      const value = evaluate(rule, metric)?.nodeValue
      return Number(value) === value ? (value as number) : 0
    },
    ...index,
    categories: orderedCategories,
    subcategories,
  }
}

export type Simulator = ReturnType<typeof createSimulator>
