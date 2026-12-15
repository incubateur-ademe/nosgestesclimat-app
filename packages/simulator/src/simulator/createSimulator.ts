import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { orderedCategories } from '../model/categories.ts'
import type { SimulatorModel } from '../model/createModel.ts'
import { toNumericValue } from '../model/safeEvaluate.ts'
import type { Metric } from '../types.ts'
import type { Answer } from './answers/answer.ts'
import {
  answerQuestion as writeAnswer,
  clearAnswer as writeClearAnswer,
  dismissNotification as writeDismissNotification,
  foldQuestions as writeFoldQuestions,
  applySuggestion as writeSuggestion,
  type SimulationBase,
  type SimulationUpdate,
} from './answers/writeAnswers.ts'
import { getQuestion } from './questions/getQuestion.ts'
import { getQuestions } from './questions/getQuestions.ts'
import {
  deriveSimulationStatus,
  isCompletedSimulationStatus,
  type SimulationStatus,
} from './status.ts'

export interface SimulationState extends SimulationBase {
  status: SimulationStatus
}

export interface SimulatorOptions {
  model: SimulatorModel
  state: SimulationState
  setState: (state: SimulationState) => void
}

/** Bind a compiled model, owned by this simulator, to controlled simulation state. */
export function createSimulator({
  model,
  state: initialState,
  setState,
}: SimulatorOptions) {
  let state = initialState
  model.setSituation(state.situation)

  const commit = (update: SimulationUpdate) => {
    const situation = update.situation ?? state.situation
    const foldedSteps = update.foldedSteps ?? state.foldedSteps
    if (situation === state.situation && foldedSteps === state.foldedSteps) {
      return
    }
    model.setSituation(situation)
    const status = isCompletedSimulationStatus(state.status)
      ? state.status
      : deriveSimulationStatus(
          state.status,
          getQuestions({ model, situation, foldedSteps })
        )
    state = { situation, foldedSteps, status }
    setState(state)
  }

  return {
    get situation(): SimulationState['situation'] {
      return state.situation
    },
    get foldedSteps(): DottedName[] {
      return state.foldedSteps
    },
    get status(): SimulationStatus {
      return state.status
    },
    getQuestion: (name: DottedName) =>
      getQuestion({
        model,
        dottedName: name,
        situation: state.situation,
        foldedSteps: state.foldedSteps,
      }),
    getQuestions: () =>
      getQuestions({
        model,
        situation: state.situation,
        foldedSteps: state.foldedSteps,
      }),
    getNumericValue: (name: DottedName, metric?: Metric): number =>
      toNumericValue(model.evaluate(name, metric)?.nodeValue),
    hasRule: model.hasRule,
    isNotApplicable: (name: DottedName): boolean =>
      model.evaluate({ 'est non applicable': name })?.nodeValue === true,
    answerQuestion: (
      name: DottedName,
      answer: Answer,
      options?: { fold?: boolean }
    ) => {
      commit(writeAnswer(model, state, name, answer, options))
    },
    applySuggestion: (name: DottedName, label: string) => {
      commit(writeSuggestion(model, state, name, label))
    },
    clearAnswer: (name: DottedName) => {
      const update = writeClearAnswer(model, state, name)
      if (update) commit(update)
    },
    foldQuestions: (names: DottedName[]) => {
      commit(writeFoldQuestions(state.foldedSteps, names))
    },
    dismissNotification: (name: DottedName) => {
      commit(writeDismissNotification(model, state, name))
    },
    categories: orderedCategories,
    subcategories: model.subcategories,
    everyQuestions: model.everyQuestions,
    // Still read by RulePage and getComputedResults.
    get engine() {
      return model.engine
    },
  }
}

export type Simulator = ReturnType<typeof createSimulator>
