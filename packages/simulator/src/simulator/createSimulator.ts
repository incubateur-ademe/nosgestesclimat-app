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
  type SimulationBase,
  type SimulationUpdate,
} from './answers/writeAnswers.ts'
import { getQuestion } from './questions/getQuestion.ts'
import { getQuestions } from './questions/getQuestions.ts'
import type { QuestionSelection } from './questions/questionSelection.ts'

export type SimulationState = SimulationBase

export interface SimulatorOptions {
  model: SimulatorModel
  state: SimulationState
  setState: (state: SimulationState) => void
  questionSelection: QuestionSelection
  /** Folded steps frozen from a previous pass, hidden from navigation and progression. */
  lockedFoldedSteps?: readonly DottedName[]
}

/**
 * Bind a compiled model to its controlled simulation state.
 *
 * @param options.model - Compiled model owned by this simulator; commits mutate its situation.
 * @param options.state - Simulation state read and updated by the simulator.
 * @param options.setState - Receives the next state after each effective commit.
 * @param options.questionSelection - Ordered namespaces defining which questions the simulator asks.
 * @param options.lockedFoldedSteps - Steps already folded before the current pass.
 */
export function createSimulator(options: SimulatorOptions) {
  const {
    model,
    state: initialState,
    setState,
    questionSelection,
    lockedFoldedSteps,
  } = options
  let state = initialState
  model.setSituation(state.situation)

  const commit = (update: SimulationUpdate) => {
    const situation = update.situation ?? state.situation
    const foldedSteps = update.foldedSteps ?? state.foldedSteps
    if (situation === state.situation && foldedSteps === state.foldedSteps) {
      return
    }
    model.setSituation(situation)
    state = { situation, foldedSteps }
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
    /** Committed state and metadata for one question. */
    getQuestion: (name: DottedName) =>
      getQuestion({
        model,
        dottedName: name,
        situation: state.situation,
        foldedSteps: state.foldedSteps,
      }),
    /** Question lists for the current state, scoped to the simulator's question selection. */
    getQuestions: () =>
      getQuestions({
        model,
        situation: state.situation,
        foldedSteps: state.foldedSteps,
        lockedFoldedSteps,
        questionSelection,
      }),
    /** Numeric value for `name` under `metric` (carbone by default), 0 when non-numeric. */
    getNumericValue: (name: DottedName, metric?: Metric): number =>
      toNumericValue(model.evaluate(name, metric)?.nodeValue),
    /** Whether the model defines `name`. */
    hasRule: model.hasRule,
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
