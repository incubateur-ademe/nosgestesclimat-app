import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  type Answer,
  type AnswerKind,
  answerToSituation,
  clearedSituation,
} from './answer.ts'
import { checkIfDottedNameShouldNotBeIgnored } from './checkIfDottedNameShouldNotBeIgnored.ts'
import type {
  Engine,
  MissingVariables,
  SafeEvaluate,
  Situation,
} from './types.ts'

/** What the writes need from the model. */
export interface WriteContext {
  engine: Engine
  safeEvaluate: SafeEvaluate
  rawMissingVariables: MissingVariables
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
}

/**
 * A change to apply to the simulation. Folded steps are updated from the
 * current list: one computed during a render would drop the folds added since.
 */
export interface SimulationUpdate {
  situation?: Situation
  foldedSteps?: (foldedSteps: DottedName[]) => DottedName[]
}

const isRelevant = (ctx: WriteContext, dottedName: DottedName) =>
  checkIfDottedNameShouldNotBeIgnored({
    dottedName,
    safeEvaluate: ctx.safeEvaluate,
    rawMissingVariables: ctx.rawMissingVariables,
  })

/**
 * Writes into the engine, in place, and returns its situation once the answers
 * that no longer apply are dropped. The patch goes over the engine's live
 * situation: one read during a render would erase the answers committed since.
 */
function writeToEngine(
  ctx: WriteContext,
  patch: Partial<Record<DottedName, Situation[DottedName] | undefined>>
): Situation {
  ctx.engine.setSituation({ ...ctx.engine.getSituation(), ...patch })

  const cleanSituation = Object.fromEntries(
    Object.entries(ctx.engine.getSituation()).filter(([dottedName]) =>
      isRelevant(ctx, dottedName as DottedName)
    )
  ) as Situation

  ctx.engine.setSituation(cleanSituation)

  return cleanSituation
}

const keepRelevantAndFold =
  (ctx: WriteContext, questions: DottedName[]) =>
  (foldedSteps: DottedName[]) => {
    const kept = foldedSteps.filter((foldedStep) => isRelevant(ctx, foldedStep))
    for (const question of questions) {
      if (!kept.includes(question)) kept.push(question)
    }
    return kept
  }

const situationOf = (
  ctx: WriteContext,
  answers: Partial<Record<DottedName, Answer>>
): Situation =>
  Object.assign(
    {},
    ...Object.entries(answers).map(([question, answer]) =>
      answerToSituation(
        question as DottedName,
        answer,
        ctx.everyMosaicChildrenWithParent[question as DottedName]
      )
    )
  ) as Situation

/** The person answered: commit the answers and fold their questions. */
export function answerQuestions(
  ctx: WriteContext,
  answers: Partial<Record<DottedName, Answer>>
): SimulationUpdate {
  return {
    situation: writeToEngine(ctx, situationOf(ctx, answers)),
    foldedSteps: keepRelevantAndFold(ctx, Object.keys(answers) as DottedName[]),
  }
}

/**
 * Commit answers the person did not give to an asked question: the test
 * derives them, or keeps them aside. Their questions are not folded.
 */
export function commitAnswers(
  ctx: WriteContext,
  answers: Partial<Record<DottedName, Answer>>
): SimulationUpdate {
  return {
    situation: writeToEngine(ctx, situationOf(ctx, answers)),
    foldedSteps: keepRelevantAndFold(ctx, []),
  }
}

/** Withdraw an answer. The question stays folded. */
export function clearAnswer(
  ctx: WriteContext,
  { question, kind }: { question: DottedName; kind: AnswerKind }
): SimulationUpdate {
  return {
    situation: writeToEngine(
      ctx,
      clearedSituation(
        question,
        kind,
        ctx.everyMosaicChildrenWithParent[question]
      )
    ),
    foldedSteps: keepRelevantAndFold(ctx, [question]),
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
  ctx: WriteContext,
  notification: DottedName
): SimulationUpdate {
  return {
    situation: writeToEngine(ctx, { [notification]: 0 }),
    foldedSteps: keepRelevantAndFold(ctx, []),
  }
}
