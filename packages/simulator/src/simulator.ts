import type {
  DottedName,
  NGCRuleNode,
  NGCRules,
} from '@incubateur-ademe/nosgestesclimat'
import type { EvaluatedNode, NodeKind, PublicodesExpression } from 'publicodes'
import Engine from 'publicodes'
import {
  orderedCategories,
  orderedTestCategoriesWithProfile,
} from './categories.ts'
import { getQuestionKind } from './getQuestionKind.ts'
import { getQuestionModel } from './getQuestionModel.ts'
import { getRuleProjection } from './getRuleProjection.ts'
import { getRules } from './getRules.ts'
import { getSubcategories } from './getSubcategories.ts'
import type { Logger } from './logger.ts'
import {
  stateFromSituation,
  type QuestionState,
  type StateKind,
} from './questionState.ts'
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
  applySuggestion,
  clearAnswer,
  dismissNotification,
  foldQuestions,
  type SimulationUpdate,
} from './writeAnswers.ts'

export interface SimulationState {
  situation: Situation
  foldedSteps: DottedName[]
}

export type SimulationStateUpdater = (
  updater: (prev: SimulationState) => SimulationState
) => void

export interface ModelOptions {
  rules: Partial<NGCRules>
  root?: DottedName
  logger: Logger
}

export interface BoundSimulatorOptions {
  model: SimulatorModel
  state: SimulationState
  setState: SimulationStateUpdater
}

export interface StandaloneSimulatorOptions extends ModelOptions {
  situation: Situation
  foldedSteps?: DottedName[]
}

export type SimulatorOptions =
  BoundSimulatorOptions | StandaloneSimulatorOptions

interface CompiledModel {
  root: DottedName
  engine: Engine<DottedName>
  base: Model
  everyQuestions: DottedName[]
  subcategories: DottedName[]
  syncSituation: (situation: Situation) => void
  markSituationApplied: (situation: Situation) => void
}

/** Opaque compiled rules model, created once per rules/root pair. */
export type SimulatorModel = CompiledModel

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

  const base: Model = {
    engine,
    evaluate,
    getRule,
    parsedRules: index.parsedRules,
    everyNotifications: index.everyNotifications,
    everyMosaicChildrenWithParent: index.everyMosaicChildrenWithParent,
    rawMissingVariables: index.rawMissingVariables,
  }

  let appliedSituation: Situation | undefined

  return {
    root,
    engine,
    base,
    everyQuestions: index.everyQuestions,
    subcategories,
    syncSituation(situation: Situation) {
      if (situation === appliedSituation) return
      engine.setSituation(situation)
      appliedSituation = situation
    },
    markSituationApplied(situation: Situation) {
      appliedSituation = situation
    },
  }
}

/**
 * Bind a compiled model to an external state/setState pair, or create a
 * standalone simulator with its own in-memory state.
 */
export function createSimulator(options: SimulatorOptions) {
  let compiled: CompiledModel
  let getState: () => SimulationState
  let setState: SimulationStateUpdater

  if ('model' in options) {
    compiled = options.model
    const boundState = options.state
    compiled.syncSituation(boundState.situation)
    getState = () => boundState
    setState = options.setState
  } else {
    compiled = createModel(options)
    let localState: SimulationState = {
      situation: options.situation,
      foldedSteps: [...(options.foldedSteps ?? [])],
    }
    compiled.syncSituation(localState.situation)
    getState = () => localState
    setState = (updater) => {
      localState = updater(localState)
    }
  }

  const { base, root, engine, everyQuestions, subcategories } = compiled

  const questionKindOf = (name: DottedName): StateKind | undefined => {
    const kind = getQuestionKind({
      dottedName: name,
      rule: base.getRule(name),
      evaluation: base.evaluate(name),
    })
    return kind && kind !== 'notQuestion' ? kind : undefined
  }

  const apply = (update: SimulationUpdate) => {
    if (update.situation) {
      compiled.markSituationApplied(update.situation)
    }
    setState((prev) => ({
      situation: update.situation ?? prev.situation,
      foldedSteps: update.foldedSteps
        ? update.foldedSteps(prev.foldedSteps)
        : prev.foldedSteps,
    }))
  }

  return {
    get situation(): Situation {
      return getState().situation
    },
    get foldedSteps(): DottedName[] {
      return getState().foldedSteps
    },
    getQuestion<T extends PublicodesValue = PublicodesValue>(
      name: DottedName,
      metric?: Metric
    ) {
      const { situation, foldedSteps } = getState()
      const projection = getRuleProjection<T>({
        model: base,
        dottedName: name,
        situation,
        foldedSteps,
        metric,
      })
      const kind = projection.kind
      return {
        ...projection,
        state:
          kind && kind !== 'notQuestion'
            ? stateFromSituation(
                kind,
                situation,
                name,
                projection.questionsOfMosaicFromParent
              )
            : undefined,
      }
    },
    getQuestions() {
      const { foldedSteps } = getState()
      return getQuestionModel({
        root,
        evaluate: base.evaluate,
        categories: orderedTestCategoriesWithProfile,
        subcategories,
        foldedSteps,
        everyQuestions,
        everyMosaicChildrenWithParent: base.everyMosaicChildrenWithParent,
      })
    },
    getNumericValue(name: DottedName, metric?: Metric): number {
      const v = base.evaluate(name, metric)?.nodeValue
      return Number(v) === v ? (v as number) : 0
    },
    hasRule(name: DottedName): boolean {
      return base.getRule(name) !== undefined
    },
    isNotApplicable(name: DottedName): boolean {
      return base.evaluate({ 'est non applicable': name })?.nodeValue === true
    },
    answerQuestion(
      name: DottedName,
      answer: QuestionState,
      options?: { fold?: boolean }
    ) {
      apply(answerQuestions(base, { [name]: answer }, options))
    },
    applySuggestion(name: DottedName, label: string) {
      apply(applySuggestion(base, name, label))
    },
    clearAnswer(name: DottedName) {
      const kind = questionKindOf(name)
      if (kind) apply(clearAnswer(base, { question: name, kind }))
    },
    foldQuestions(names: DottedName[]) {
      apply(foldQuestions(names))
    },
    dismissNotification(name: DottedName) {
      apply(dismissNotification(base, name))
    },
    categories: orderedCategories,
    subcategories,
    everyQuestions,
    // Still read by RulePage and getComputedResults.
    engine,
  }
}

export type Simulator = ReturnType<typeof createSimulator>
