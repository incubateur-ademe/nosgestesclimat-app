import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer } from './answers/answer.ts'
import {
  answerQuestion,
  applySuggestion,
  clearAnswer,
  dismissNotification,
  foldQuestions,
  type SimulationUpdate,
} from './answers/writeAnswers.ts'
import { orderedCategories } from './model/categories.ts'
import type { SimulatorModel } from './model/createModel.ts'
import { toNumericValue } from './model/safeEvaluate.ts'
import { getRuleProjection } from './question/getRuleProjection.ts'
import type { Metric, PublicodesValue, Situation } from './types.ts'

export interface SimulationState {
  situation: Situation
  foldedSteps: DottedName[]
}

export type QuestionDrafts = Partial<Record<DottedName, Answer>>

export interface SimulatorOptions {
  model: SimulatorModel
  state?: Partial<SimulationState>
  setState?: (updater: (prev: SimulationState) => SimulationState) => void
  drafts?: QuestionDrafts
  setDrafts?: (updater: (prev: QuestionDrafts) => QuestionDrafts) => void
}

/** Bind a compiled model to simulation state and optional drafts. */
export function createSimulator({
  model,
  state: initialState,
  setState: externalSetState,
  drafts: initialDrafts,
  setDrafts: externalSetDrafts,
}: SimulatorOptions) {
  let state: SimulationState = {
    situation: initialState?.situation ?? {},
    foldedSteps: initialState?.foldedSteps ?? [],
  }
  let drafts: QuestionDrafts = initialDrafts ?? {}

  const updateState = (updater: (prev: SimulationState) => SimulationState) => {
    state = updater(state)
    externalSetState?.(updater)
  }

  const updateDrafts = (updater: (prev: QuestionDrafts) => QuestionDrafts) => {
    drafts = updater(drafts)
    externalSetDrafts?.(updater)
  }

  const dropDraft = (name: DottedName) => {
    updateDrafts((prev) => {
      if (!(name in prev)) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const apply = (update: SimulationUpdate) => {
    updateState((prev) => ({
      situation: update.situation ?? prev.situation,
      foldedSteps: update.foldedSteps
        ? update.foldedSteps(prev.foldedSteps)
        : prev.foldedSteps,
    }))
  }

  return {
    get situation(): Situation {
      return state.situation
    },
    get foldedSteps(): DottedName[] {
      return state.foldedSteps
    },
    get drafts(): QuestionDrafts {
      return drafts
    },
    getRule: <T extends PublicodesValue = PublicodesValue>(
      name: DottedName,
      metric?: Metric
    ) => {
      model.setSituation(state.situation)
      return getRuleProjection<T>({
        model,
        dottedName: name,
        situation: state.situation,
        foldedSteps: state.foldedSteps,
        draft: drafts[name],
        metric,
      })
    },
    getQuestions: () => model.getQuestions(state.situation, state.foldedSteps),
    getNumericValue: (name: DottedName, metric?: Metric): number => {
      model.setSituation(state.situation)
      return toNumericValue(model.evaluate(name, metric)?.nodeValue)
    },
    hasRule: (name: DottedName): boolean => model.getRule(name) !== undefined,
    isNotApplicable: (name: DottedName): boolean => {
      model.setSituation(state.situation)
      return model.evaluate({ 'est non applicable': name })?.nodeValue === true
    },
    setDraft: (name: DottedName, answer: Answer) => {
      updateDrafts((prev) => ({ ...prev, [name]: answer }))
    },
    commitDraft: (name: DottedName, options?: { fold?: boolean }) => {
      const draft = drafts[name]
      if (!draft) return
      dropDraft(name)
      apply(answerQuestion(model, state.situation, name, draft, options))
    },
    answerQuestion: (
      name: DottedName,
      answer: Answer,
      options?: { fold?: boolean }
    ) => {
      dropDraft(name)
      apply(answerQuestion(model, state.situation, name, answer, options))
    },
    applySuggestion: (name: DottedName, label: string) => {
      dropDraft(name)
      apply(applySuggestion(model, state.situation, name, label))
    },
    clearAnswer: (name: DottedName) => {
      dropDraft(name)
      const update = clearAnswer(model, state.situation, name)
      if (update) apply(update)
    },
    foldQuestions: (names: DottedName[]) => {
      apply(foldQuestions(names))
    },
    dismissNotification: (name: DottedName) => {
      apply(dismissNotification(model, state.situation, name))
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
