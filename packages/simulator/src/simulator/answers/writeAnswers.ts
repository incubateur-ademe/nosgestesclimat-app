import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { SimulatorModel } from '../../model/createModel.ts'
import type { Situation } from '../../types.ts'
import { answerToSituation, type Answer } from './answer.ts'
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

/** Remove questions from foldedSteps so they are asked again. */
export function unfoldQuestions(
  baseFoldedSteps: DottedName[],
  questions: DottedName[]
): SimulationUpdate {
  const foldedSteps = baseFoldedSteps.filter(
    (foldedStep) => !questions.includes(foldedStep)
  )
  if (foldedSteps.length === baseFoldedSteps.length) {
    return { foldedSteps: baseFoldedSteps }
  }
  return { foldedSteps }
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
