import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import { checkIfDottedNameShouldNotBeIgnored } from './checkIfDottedNameShouldNotBeIgnored.ts'
import { getQuestionKind } from './getQuestionKind.ts'
import {
  clearedSituation,
  stateToSituation,
  type QuestionState,
  type StateKind,
} from './questionState.ts'
import type { Model, Situation } from './types.ts'

/**
 * A change to apply to the simulation. Folded steps are updated from the
 * current list: one computed during a render would drop the folds added since.
 */
export interface SimulationUpdate {
  situation?: Situation
  foldedSteps?: (foldedSteps: DottedName[]) => DottedName[]
}

const isRelevant = (model: Model, dottedName: DottedName) =>
  checkIfDottedNameShouldNotBeIgnored({
    dottedName,
    safeEvaluate: model.evaluate,
    rawMissingVariables: model.rawMissingVariables,
  })

/**
 * Writes into the engine, in place, and returns its situation once the answers
 * that no longer apply are dropped. The patch goes over the engine's live
 * situation: one read during a render would erase the answers committed since.
 */
function writeToEngine(
  model: Model,
  patch: Partial<Record<DottedName, Situation[DottedName] | undefined>>
): Situation {
  model.engine.setSituation({
    ...model.engine.getSituation(),
    ...patch,
  })

  const cleanSituation = Object.fromEntries(
    Object.entries(model.engine.getSituation()).filter(([dottedName]) =>
      isRelevant(model, dottedName as DottedName)
    )
  ) as Situation

  model.engine.setSituation(cleanSituation)

  return cleanSituation
}

const keepRelevantAndFold =
  (model: Model, questions: DottedName[]) => (foldedSteps: DottedName[]) => {
    const kept = foldedSteps.filter((foldedStep) =>
      isRelevant(model, foldedStep)
    )
    for (const question of questions) {
      if (!kept.includes(question)) kept.push(question)
    }
    return kept
  }

const situationOf = (
  model: Model,
  states: Partial<Record<DottedName, QuestionState>>
): Situation =>
  Object.assign(
    {},
    ...Object.entries(states).map(([question, state]) =>
      stateToSituation(
        question as DottedName,
        state,
        model.everyMosaicChildrenWithParent[question as DottedName]
      )
    )
  ) as Situation

/** Commit answers and optionally fold their questions. */
export function answerQuestions(
  model: Model,
  states: Partial<Record<DottedName, QuestionState>>,
  { fold = true }: { fold?: boolean } = {}
): SimulationUpdate {
  return {
    situation: writeToEngine(model, situationOf(model, states)),
    foldedSteps: keepRelevantAndFold(
      model,
      fold ? (Object.keys(states) as DottedName[]) : []
    ),
  }
}

/** Withdraw an answer. The question stays folded. */
export function clearAnswer(
  model: Model,
  { question, kind }: { question: DottedName; kind: StateKind }
): SimulationUpdate {
  return {
    situation: writeToEngine(
      model,
      clearedSituation(
        question,
        kind,
        model.everyMosaicChildrenWithParent[question]
      )
    ),
    foldedSteps: keepRelevantAndFold(model, [question]),
  }
}

/** Move past questions without answering them. */
export function foldQuestions(questions: DottedName[]): SimulationUpdate {
  return {
    foldedSteps: (foldedSteps) => [
      ...foldedSteps,
      ...questions.filter(
        (question, index) =>
          !foldedSteps.includes(question) &&
          questions.indexOf(question) === index
      ),
    ],
  }
}

/** Silence a notification. It is not a question: nothing is folded. */
export function dismissNotification(
  model: Model,
  notification: DottedName
): SimulationUpdate {
  return {
    situation: writeToEngine(model, { [notification]: 0 }),
    foldedSteps: keepRelevantAndFold(model, []),
  }
}

/**
 * Apply a suggestion by name directly into the situation and fold the question.
 * Unknown names are a bug.
 */
export function applySuggestion(
  model: Model,
  question: DottedName,
  label: string
): SimulationUpdate {
  const rule = model.getRule(question)
  const suggestions = (rule?.rawNode.mosaique?.suggestions ??
    rule?.rawNode.suggestions) as Record<string, unknown> | undefined
  const value = suggestions?.[label]
  if (value === undefined) {
    throw new Error(`Unknown suggestion "${label}" for ${question}`)
  }
  const kind = getQuestionKind({
    dottedName: question,
    rule,
    evaluation: model.evaluate(question),
  })
  if (kind === 'notQuestion' || kind === undefined) {
    throw new Error(`${question} is not a question`)
  }

  return {
    situation: writeToEngine(
      model,
      suggestionToSituation(model, question, kind, value)
    ),
    foldedSteps: keepRelevantAndFold(model, [question]),
  }
}

function suggestionToSituation(
  model: Model,
  question: DottedName,
  kind: StateKind,
  value: unknown
): Situation {
  if (kind === 'selectMosaic' || kind === 'numberMosaic') {
    const children = model.everyMosaicChildrenWithParent[question] ?? []
    const defaultValue = kind === 'selectMosaic' ? 'non' : 0
    const patch: Situation = Object.fromEntries(
      children.map((child) => [child, defaultValue])
    )
    for (const [part, partValue] of Object.entries(
      value as Record<string, unknown>
    )) {
      const resolved = utils.disambiguateReference(
        model.parsedRules ?? {},
        question,
        part
      ) as DottedName
      patch[resolved] = partValue as Situation[DottedName]
    }
    return patch
  }
  return { [question]: value as Situation[DottedName] }
}
