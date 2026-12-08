import type {
  DottedName,
  NGCRuleNode,
  NGCRules,
} from '@incubateur-ademe/nosgestesclimat'
import type { EvaluatedNode, NodeKind, PublicodesExpression } from 'publicodes'
import Engine from 'publicodes'
import type { Logger } from '../logger.ts'
import { getQuestionModel } from '../questions/getQuestionModel.ts'
import {
  CARBONE,
  type Metric,
  type MissingVariables,
  type ParsedRules,
  type PublicodesValue,
  type SafeEvaluate,
  type Situation,
} from '../types.ts'
import {
  orderedCategories,
  orderedTestCategoriesWithProfile,
} from './categories.ts'
import { getRules } from './getRules.ts'
import { getSubcategories } from './getSubcategories.ts'
import { safeEvaluate } from './safeEvaluate.ts'
import { safeGetRule } from './safeGetRule.ts'

export interface ModelOptions {
  rules: Partial<NGCRules>
  root?: DottedName
  logger: Logger
}

export type QuestionModel = ReturnType<typeof getQuestionModel>

/** Compiled rules model and engine wrappers, reusable across state updates. */
export interface SimulatorModel {
  root: DottedName
  engine: Engine<DottedName>
  evaluate: SafeEvaluate
  getRule: (rule: DottedName) => NGCRuleNode | undefined
  setSituation: (situation: Situation) => void
  getQuestions: (
    situation: Situation,
    foldedSteps: DottedName[]
  ) => QuestionModel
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

  let currentSituation: Situation | undefined
  let cachedQuestions:
    | {
        situation: Situation
        foldedSteps: DottedName[]
        result: QuestionModel
      }
    | undefined

  const setSituation = (situation: Situation) => {
    if (situation === currentSituation) return
    engine.setSituation(situation)
    currentSituation = situation
    cachedQuestions = undefined
  }

  const getQuestions = (
    situation: Situation,
    foldedSteps: DottedName[]
  ): QuestionModel => {
    setSituation(situation)
    if (
      cachedQuestions &&
      cachedQuestions.situation === situation &&
      cachedQuestions.foldedSteps === foldedSteps
    ) {
      return cachedQuestions.result
    }
    const result = getQuestionModel({
      root,
      evaluate,
      categories: orderedTestCategoriesWithProfile,
      subcategories,
      foldedSteps,
      everyQuestions: index.everyQuestions,
      everyMosaicChildrenWithParent: index.everyMosaicChildrenWithParent,
    })
    cachedQuestions = { situation, foldedSteps, result }
    return result
  }

  return {
    root,
    engine,
    evaluate,
    getRule,
    setSituation,
    getQuestions,
    parsedRules: index.parsedRules,
    everyQuestions: index.everyQuestions,
    everyNotifications: index.everyNotifications,
    everyMosaicChildrenWithParent: index.everyMosaicChildrenWithParent,
    rawMissingVariables: index.rawMissingVariables,
    subcategories,
  }
}
