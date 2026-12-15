import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { utils } from 'publicodes'
import type { SimulatorModel } from '../../model/createModel.ts'
import type { Situation } from '../../types.ts'
import { getQuestionKind } from '../questions/getQuestionKind.ts'
import {
  answerToSituation,
  clearedSituation,
  type Answer,
  type AnswerKind,
} from './answer.ts'
import { isRuleRelevant } from './isRuleRelevant.ts'

/** Base state read by answer writes. */
export interface SimulationBase {
  situation: Situation
  foldedSteps: DottedName[]
}

/** A change to apply to the simulation. */
export interface SimulationUpdate {
  situation?: Situation
  foldedSteps?: DottedName[]
}

const isRelevant = (model: SimulatorModel, dottedName: DottedName) =>
  isRuleRelevant({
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
    rule: model.hasRule(question) ? model.getRule(question) : undefined,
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

const keepRelevantAndFold = (
  model: SimulatorModel,
  baseFoldedSteps: DottedName[],
  questions: DottedName[]
): DottedName[] => {
  const kept = baseFoldedSteps.filter((foldedStep) =>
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
  base: SimulationBase,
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
    situation: writeToEngine(model, base.situation, patch),
    foldedSteps: keepRelevantAndFold(
      model,
      base.foldedSteps,
      fold ? [question] : []
    ),
  }
}

/** Withdraw an answer. The question stays folded. */
export function clearAnswer(
  model: SimulatorModel,
  base: SimulationBase,
  question: DottedName
): SimulationUpdate | undefined {
  model.setSituation(base.situation)
  const kind = getAnswerKind(model, question)
  if (!kind) return undefined
  return {
    situation: writeToEngine(
      model,
      base.situation,
      clearedSituation(
        question,
        kind,
        model.everyMosaicChildrenWithParent[question]
      )
    ),
    foldedSteps: keepRelevantAndFold(model, base.foldedSteps, [question]),
  }
}

/** Move past questions without answering them. */
export function foldQuestions(
  baseFoldedSteps: DottedName[],
  questions: DottedName[]
): SimulationUpdate {
  const newQuestions = questions.filter(
    (question, index) =>
      !baseFoldedSteps.includes(question) &&
      questions.indexOf(question) === index
  )
  if (newQuestions.length === 0) return { foldedSteps: baseFoldedSteps }
  return { foldedSteps: [...baseFoldedSteps, ...newQuestions] }
}

/** Silence a notification. It is not a question: nothing is folded. */
export function dismissNotification(
  model: SimulatorModel,
  base: SimulationBase,
  notification: DottedName
): SimulationUpdate {
  return {
    situation: writeToEngine(model, base.situation, { [notification]: 0 }),
    foldedSteps: keepRelevantAndFold(model, base.foldedSteps, []),
  }
}

/**
 * Apply a suggestion by name directly into the situation and fold the question.
 * Unknown names are a bug.
 */
export function applySuggestion(
  model: SimulatorModel,
  base: SimulationBase,
  question: DottedName,
  label: string
): SimulationUpdate {
  model.setSituation(base.situation)
  const suggestion = model
    .getRule(question)
    .suggestions.find((entry) => entry.label === label)
  if (suggestion === undefined) {
    throw new Error(`Unknown suggestion "${label}" for ${question}`)
  }
  const kind = getAnswerKind(model, question)
  if (!kind) {
    throw new Error(`${question} is not a question`)
  }

  return {
    situation: writeToEngine(
      model,
      base.situation,
      suggestionToSituation(model, question, kind, suggestion.value)
    ),
    foldedSteps: keepRelevantAndFold(model, base.foldedSteps, [question]),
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
