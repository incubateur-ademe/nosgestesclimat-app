import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { orderedCategories } from '../model/categories.ts'
import type { SimulatorModel } from '../model/createModel.ts'
import { toNumericValue } from '../model/safeEvaluate.ts'
import type { Metric } from '../types.ts'
import type { Answer } from './answers/answer.ts'
import { getSuggestionAnswer } from './answers/getSuggestionAnswer.ts'
import {
  answerQuestion as writeAnswer,
  dismissNotification as writeDismissNotification,
  foldQuestions as writeFoldQuestions,
  unfoldQuestions as writeUnfoldQuestions,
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

/**
 * Bind a compiled model to its controlled simulation state.
 *
 * @param options.model - Compiled model owned by this simulator; commits mutate its situation.
 * @param options.state - Simulation state read and updated by the simulator.
 * @param options.setState - Receives the next state after each effective commit.
 */
export function createSimulator(options: SimulatorOptions) {
  const { model, state: initialState, setState } = options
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
    /** Situation values committed so far. */
    get situation(): SimulationState['situation'] {
      return state.situation
    },
    /** Questions answered or skipped, in fold order. */
    get foldedSteps(): DottedName[] {
      return state.foldedSteps
    },
    /** Lifecycle status derived at commit time; a completed simulation never downgrades. */
    get status(): SimulationStatus {
      return state.status
    },
    /** Committed state and metadata for one question. */
    getQuestion: (name: DottedName) =>
      getQuestion({
        model,
        dottedName: name,
        situation: state.situation,
        foldedSteps: state.foldedSteps,
      }),
    /** Question lists for the current state. */
    getQuestions: () =>
      getQuestions({
        model,
        situation: state.situation,
        foldedSteps: state.foldedSteps,
      }),
    /** Numeric value for `name` under `metric` (carbone by default), 0 when non-numeric. */
    getNumericValue: (name: DottedName, metric?: Metric): number =>
      toNumericValue(model.evaluate(name, metric)?.nodeValue),
    /** Whether the model defines `name`. */
    hasRule: model.hasRule,
    /** Whether `name` is not applicable in the current situation. */
    isNotApplicable: (name: DottedName): boolean =>
      model.evaluate({ 'est non applicable': name })?.nodeValue === true,
    /** Commit an answer; folds the question unless `fold` is false. */
    answerQuestion: (
      name: DottedName,
      answer: Answer,
      options?: { fold?: boolean }
    ) => {
      commit(writeAnswer(model, state, name, answer, options))
    },
    /** Resolve a named suggestion into the answer it applies. */
    getSuggestionAnswer: (name: DottedName, label: string): Answer =>
      getSuggestionAnswer(model, name, label),
    /** Move past questions without answering them. */
    foldQuestions: (names: DottedName[]) => {
      commit(writeFoldQuestions(state.foldedSteps, names))
    },
    /** Remove questions from foldedSteps so they are asked again. */
    unfoldQuestions: (names: DottedName[]) => {
      commit(writeUnfoldQuestions(state.foldedSteps, names))
    },
    /** Silence a notification in the current situation without folding. */
    dismissNotification: (name: DottedName) => {
      commit(writeDismissNotification(model, state, name))
    },
    /** Categories in display order. */
    categories: orderedCategories,
    /** Subcategory rules derived from the model. */
    subcategories: model.subcategories,
    /** Every question rule in the model. */
    everyQuestions: model.everyQuestions,
    /** Underlying Publicodes engine, still read by RulePage and getComputedResults. */
    get engine() {
      return model.engine
    },
  }
}

export type Simulator = ReturnType<typeof createSimulator>
