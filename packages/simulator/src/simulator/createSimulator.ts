import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  orderedCategories,
  orderedTestCategoriesWithProfile,
} from '../model/categories.ts'
import type { SimulatorModel } from '../model/createModel.ts'
import { toNumericValue } from '../model/safeEvaluate.ts'
import type { Metric, PublicodesValue, Situation } from '../types.ts'
import type { Answer } from './answers/answer.ts'
import {
  answerQuestion as writeAnswer,
  clearAnswer as writeClearAnswer,
  dismissNotification as writeDismissNotification,
  foldQuestions as writeFoldQuestions,
  applySuggestion as writeSuggestion,
  type SimulationUpdate,
} from './answers/writeAnswers.ts'
import {
  getQuestions as computeQuestions,
  type QuestionModel,
} from './questions/getQuestions.ts'
import { getQuestionProjection } from './rule/getQuestionProjection.ts'
import { getRuleProjection } from './rule/getRuleProjection.ts'
import {
  deriveSimulationStatus,
  isCompletedSimulationStatus,
  type SimulationStatus,
} from './status.ts'

export interface SimulationState {
  situation: Situation
  foldedSteps: DottedName[]
  status: SimulationStatus
}

export interface SimulatorOptions {
  model: SimulatorModel
  state?: Partial<SimulationState>
  setState?: (updater: (prev: SimulationState) => SimulationState) => void
}

/** Bind a compiled model to simulation state. */
export function createSimulator({
  model,
  state: initialState,
  setState: externalSetState,
}: SimulatorOptions) {
  let state: SimulationState = {
    situation: initialState?.situation ?? {},
    foldedSteps: initialState?.foldedSteps ?? [],
    status: initialState?.status ?? 'not_started',
  }
  let cachedQuestions:
    | {
        situation: Situation
        foldedSteps: DottedName[]
        result: QuestionModel
      }
    | undefined

  const computeQuestionsFor = (
    situation: Situation,
    foldedSteps: DottedName[]
  ): QuestionModel => {
    if (
      cachedQuestions &&
      cachedQuestions.situation === situation &&
      cachedQuestions.foldedSteps === foldedSteps
    ) {
      return cachedQuestions.result
    }
    model.setSituation(situation)
    const result = computeQuestions({
      root: model.root,
      evaluate: model.evaluate,
      categories: orderedTestCategoriesWithProfile,
      subcategories: model.subcategories,
      foldedSteps,
      everyQuestions: model.everyQuestions,
      everyMosaicChildrenWithParent: model.everyMosaicChildrenWithParent,
    })
    cachedQuestions = {
      situation,
      foldedSteps,
      result,
    }
    return result
  }

  const updateState = (updater: (prev: SimulationState) => SimulationState) => {
    state = updater(state)
    externalSetState?.(updater)
  }

  const apply = (update: SimulationUpdate) => {
    updateState((prev) => {
      const situation = update.situation ?? prev.situation
      const foldedSteps = update.foldedSteps
        ? update.foldedSteps(prev.foldedSteps)
        : prev.foldedSteps
      const status = isCompletedSimulationStatus(prev.status)
        ? prev.status
        : deriveSimulationStatus(
            prev.status,
            computeQuestionsFor(situation, foldedSteps)
          )
      return { situation, foldedSteps, status }
    })
  }

  const getRule = <T extends PublicodesValue = PublicodesValue>(
    name: DottedName,
    metric?: Metric
  ) => {
    model.setSituation(state.situation)
    return getRuleProjection<T>({
      model,
      dottedName: name,
      metric,
    })
  }

  const getQuestion = (name: DottedName) => {
    model.setSituation(state.situation)
    return getQuestionProjection({
      model,
      dottedName: name,
      situation: state.situation,
      foldedSteps: state.foldedSteps,
    })
  }

  const getQuestions = (): QuestionModel =>
    computeQuestionsFor(state.situation, state.foldedSteps)

  return {
    get situation(): Situation {
      return state.situation
    },
    get foldedSteps(): DottedName[] {
      return state.foldedSteps
    },
    get status(): SimulationStatus {
      return isCompletedSimulationStatus(state.status)
        ? state.status
        : deriveSimulationStatus(state.status, getQuestions())
    },
    getRule,
    getQuestion,
    getQuestions,
    getNumericValue: (name: DottedName, metric?: Metric): number => {
      model.setSituation(state.situation)
      return toNumericValue(model.evaluate(name, metric)?.nodeValue)
    },
    hasRule: (name: DottedName): boolean => model.getRule(name) !== undefined,
    isNotApplicable: (name: DottedName): boolean => {
      model.setSituation(state.situation)
      return model.evaluate({ 'est non applicable': name })?.nodeValue === true
    },
    answerQuestion: (
      name: DottedName,
      answer: Answer,
      options?: { fold?: boolean }
    ) => {
      apply(writeAnswer(model, state.situation, name, answer, options))
    },
    applySuggestion: (name: DottedName, label: string) => {
      apply(writeSuggestion(model, state.situation, name, label))
    },
    clearAnswer: (name: DottedName) => {
      const update = writeClearAnswer(model, state.situation, name)
      if (update) apply(update)
    },
    foldQuestions: (names: DottedName[]) => {
      apply(writeFoldQuestions(names))
    },
    dismissNotification: (name: DottedName) => {
      apply(writeDismissNotification(model, state.situation, name))
    },
    categories: orderedCategories,
    subcategories: model.subcategories,
    everyQuestions: model.everyQuestions,
    // Still read by RulePage and getComputedResults.
    get engine() {
      model.setSituation(state.situation)
      return model.engine
    },
  }
}

export type Simulator = ReturnType<typeof createSimulator>
