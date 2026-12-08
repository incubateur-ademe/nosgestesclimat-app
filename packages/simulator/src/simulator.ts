import type {
  DottedName,
  NGCRuleNode,
  NGCRules,
} from '@incubateur-ademe/nosgestesclimat'
import type { EvaluatedNode, NodeKind, PublicodesExpression } from 'publicodes'
import Engine from 'publicodes'
import { orderedCategories } from './categories.ts'
import { getQuestionModel } from './getQuestionModel.ts'
import { getRuleProjection } from './getRuleProjection.ts'
import { getRules } from './getRules.ts'
import { getSubcategories } from './getSubcategories.ts'
import type { Logger } from './logger.ts'
import { stateFromSituation, type QuestionState } from './questionState.ts'
import { safeEvaluate } from './safeEvaluate.ts'
import { safeGetRule } from './safeGetRule.ts'
import {
  CARBONE,
  type Metric,
  type Model,
  type PublicodesValue,
  type Situation,
} from './types.ts'
import {
  answerQuestions,
  clearAnswer,
  commitAnswers,
  commitSuggestion,
  dismissNotification,
  foldQuestions,
} from './writeAnswers.ts'

interface Options {
  rules: Partial<NGCRules>
  situation: Situation
  foldedSteps?: DottedName[]
  root?: DottedName
  logger: Logger
}

/**
 * The test's domain object: it owns the situation and the folded steps, reads
 * questions and values, and writes answers. Publicodes stays inside.
 */
export function createSimulator({
  rules,
  situation,
  foldedSteps = [],
  root = 'bilan',
  logger,
}: Options) {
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
  engine.setSituation(situation)
  let folds = [...foldedSteps]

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

  const apply = (update: {
    situation?: Situation
    foldedSteps?: (f: DottedName[]) => DottedName[]
  }) => {
    if (update.situation) engine.setSituation(update.situation)
    if (update.foldedSteps) folds = update.foldedSteps(folds)
  }

  const base: Model = {
    engine,
    evaluate,
    getRule,
    parsedRules: index.parsedRules,
    everyNotifications: index.everyNotifications,
    everyMosaicChildrenWithParent: index.everyMosaicChildrenWithParent,
    rawMissingVariables: index.rawMissingVariables,
  }

  const self = {
    ...base,
    get situation(): Situation {
      return engine.getSituation() as Situation
    },
    get foldedSteps(): DottedName[] {
      return folds
    },
    question(name: DottedName) {
      const projection = getRuleProjection({
        model: base,
        dottedName: name,
        situation: engine.getSituation() as Situation,
        foldedSteps: folds,
      })
      const kind = projection.kind
      return {
        ...projection,
        state:
          kind && kind !== 'notQuestion'
            ? stateFromSituation(
                kind,
                engine.getSituation() as Situation,
                name,
                projection.questionsOfMosaicFromParent
              )
            : undefined,
      }
    },
    questions() {
      return getQuestionModel({
        root,
        evaluate,
        categories: orderedCategories,
        subcategories,
        foldedSteps: folds,
        everyQuestions: index.everyQuestions,
        everyMosaicChildrenWithParent: index.everyMosaicChildrenWithParent,
      })
    },
    value(name: DottedName, metric?: Metric): number {
      const v = evaluate(name, metric)?.nodeValue
      return Number(v) === v ? (v as number) : 0
    },
    commit(name: DottedName, state: QuestionState, fold = true) {
      apply(
        fold
          ? answerQuestions(base, { [name]: state })
          : commitAnswers(base, { [name]: state })
      )
    },
    commitSuggestion(name: DottedName, label: string) {
      apply(commitSuggestion(base, name, label))
    },
    clear(name: DottedName, kind: Exclude<QuestionState['kind'], never>) {
      apply(clearAnswer(base, { question: name, kind }))
    },
    fold(names: DottedName[]) {
      apply(foldQuestions(names))
    },
    dismissNotification(name: DottedName) {
      apply(dismissNotification(base, name))
    },
  }

  // Assign, not spread: spreading would snapshot the live getters.
  return Object.assign(self, {
    getValue: (rule: DottedName) => evaluate(rule)?.nodeValue,
    getNumericValue: (rule: DottedName, metric?: Metric) =>
      self.value(rule, metric),
    ...index,
    categories: orderedCategories,
    subcategories,
  })
}

export type Simulator = ReturnType<typeof createSimulator>
