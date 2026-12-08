import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import type { SimulatorModel } from '../model/createModel.ts'
import { getQuestionKind } from '../question/getQuestionKind.ts'
import { getRawSuggestions } from '../question/getRuleContent.ts'
import type { Situation } from '../types.ts'
import {
  answerToSituation,
  clearedSituation,
  type Answer,
  type AnswerKind,
} from './answer.ts'
import { checkIfDottedNameShouldNotBeIgnored } from './checkIfDottedNameShouldNotBeIgnored.ts'

/** A change to apply to the simulation. */
export interface SimulationUpdate {
  situation?: Situation
  /** Functional updater so writes in the same tick never drop each other's folds. */
  foldedSteps?: (foldedSteps: DottedName[]) => DottedName[]
}

const isRelevant = (model: SimulatorModel, dottedName: DottedName) =>
  checkIfDottedNameShouldNotBeIgnored({
    dottedName,
    safeEvaluate: model.evaluate,
    rawMissingVariables: model.rawMissingVariables,
  })

const getAnswerKind = (
  model: SimulatorModel,
  question: DottedName
): AnswerKind | undefined => {
  const kind = getQuestionKind({
    dottedName: question,
    rule: model.getRule(question),
    evaluation: model.evaluate(question),
  })
  return kind && kind !== 'notQuestion' ? kind : undefined
}

/**
 * Applies a patch over `baseSituation`, evaluates applicability, and drops
 * rules that no longer apply.
 */
function writeToEngine(
  model: SimulatorModel,
  baseSituation: Situation,
  patch: Partial<Record<DottedName, Situation[DottedName] | undefined>>
): Situation {
  model.setSituation({
    ...baseSituation,
    ...patch,
  })

  const cleanSituation = Object.fromEntries(
    Object.entries(model.engine.getSituation()).filter(([dottedName]) =>
      isRelevant(model, dottedName as DottedName)
    )
  ) as Situation

  model.setSituation(cleanSituation)

  return cleanSituation
}

const keepRelevantAndFold =
  (model: SimulatorModel, questions: DottedName[]) =>
  (foldedSteps: DottedName[]) => {
    const kept = foldedSteps.filter((foldedStep) =>
      isRelevant(model, foldedStep)
    )
    for (const question of questions) {
      if (!kept.includes(question)) kept.push(question)
    }
    return kept
  }

/** Commit one answer and optionally fold its question. */
export function answerQuestion(
  model: SimulatorModel,
  baseSituation: Situation,
  question: DottedName,
  answer: Answer,
  { fold = true }: { fold?: boolean } = {}
): SimulationUpdate {
  const patch = answerToSituation(
    question,
    answer,
    model.everyMosaicChildrenWithParent[question]
  )
  return {
    situation: writeToEngine(model, baseSituation, patch),
    foldedSteps: keepRelevantAndFold(model, fold ? [question] : []),
  }
}

/** Withdraw an answer. The question stays folded. */
export function clearAnswer(
  model: SimulatorModel,
  baseSituation: Situation,
  question: DottedName
): SimulationUpdate | undefined {
  model.setSituation(baseSituation)
  const kind = getAnswerKind(model, question)
  if (!kind) return undefined
  return {
    situation: writeToEngine(
      model,
      baseSituation,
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
  model: SimulatorModel,
  baseSituation: Situation,
  notification: DottedName
): SimulationUpdate {
  return {
    situation: writeToEngine(model, baseSituation, { [notification]: 0 }),
    foldedSteps: keepRelevantAndFold(model, []),
  }
}

/**
 * Apply a suggestion by name directly into the situation and fold the question.
 * Unknown names are a bug.
 */
export function applySuggestion(
  model: SimulatorModel,
  baseSituation: Situation,
  question: DottedName,
  label: string
): SimulationUpdate {
  model.setSituation(baseSituation)
  const rule = model.getRule(question)
  const value = getRawSuggestions(rule)?.[label]
  if (value === undefined) {
    throw new Error(`Unknown suggestion "${label}" for ${question}`)
  }
  const kind = getAnswerKind(model, question)
  if (!kind) {
    throw new Error(`${question} is not a question`)
  }

  return {
    situation: writeToEngine(
      model,
      baseSituation,
      suggestionToSituation(model, question, kind, value)
    ),
    foldedSteps: keepRelevantAndFold(model, [question]),
  }
}

function suggestionToSituation(
  model: SimulatorModel,
  question: DottedName,
  kind: AnswerKind,
  value: unknown
): Situation {
  if (kind === 'selectMosaic' || kind === 'numberMosaic') {
    const mosaicChildren = model.everyMosaicChildrenWithParent[question] ?? []
    const defaultValue = kind === 'selectMosaic' ? 'non' : 0
    const patch: Situation = Object.fromEntries(
      mosaicChildren.map((child) => [child, defaultValue])
    )
    for (const [child, childValue] of Object.entries(
      value as Record<string, unknown>
    )) {
      const resolved = utils.disambiguateReference(
        model.parsedRules ?? {},
        question,
        child
      ) as DottedName
      patch[resolved] = childValue as Situation[DottedName]
    }
    return patch
  }
  return { [question]: value as Situation[DottedName] }
}
