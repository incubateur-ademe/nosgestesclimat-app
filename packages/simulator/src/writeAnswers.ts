import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  type Answer,
  type AnswerKind,
  answerToSituation,
  clearedSituation,
} from './answer.ts'
import { checkIfDottedNameShouldNotBeIgnored } from './checkIfDottedNameShouldNotBeIgnored.ts'
import type { Simulator } from './simulator.ts'
import type { Situation } from './types.ts'

/**
 * A change to apply to the simulation. Folded steps are updated from the
 * current list: one computed during a render would drop the folds added since.
 */
export interface SimulationUpdate {
  situation?: Situation
  foldedSteps?: (foldedSteps: DottedName[]) => DottedName[]
}

const isRelevant = (simulator: Simulator, dottedName: DottedName) =>
  checkIfDottedNameShouldNotBeIgnored({
    dottedName,
    safeEvaluate: simulator.evaluate,
    rawMissingVariables: simulator.rawMissingVariables,
  })

/**
 * Writes into the engine, in place, and returns its situation once the answers
 * that no longer apply are dropped. The patch goes over the engine's live
 * situation: one read during a render would erase the answers committed since.
 */
function writeToEngine(
  simulator: Simulator,
  patch: Partial<Record<DottedName, Situation[DottedName] | undefined>>
): Situation {
  simulator.engine.setSituation({
    ...simulator.engine.getSituation(),
    ...patch,
  })

  const cleanSituation = Object.fromEntries(
    Object.entries(simulator.engine.getSituation()).filter(([dottedName]) =>
      isRelevant(simulator, dottedName as DottedName)
    )
  ) as Situation

  simulator.engine.setSituation(cleanSituation)

  return cleanSituation
}

const keepRelevantAndFold =
  (simulator: Simulator, questions: DottedName[]) =>
  (foldedSteps: DottedName[]) => {
    const kept = foldedSteps.filter((foldedStep) =>
      isRelevant(simulator, foldedStep)
    )
    for (const question of questions) {
      if (!kept.includes(question)) kept.push(question)
    }
    return kept
  }

const situationOf = (
  simulator: Simulator,
  answers: Partial<Record<DottedName, Answer>>
): Situation =>
  Object.assign(
    {},
    ...Object.entries(answers).map(([question, answer]) =>
      answerToSituation(
        question as DottedName,
        answer,
        simulator.everyMosaicChildrenWithParent[question as DottedName]
      )
    )
  ) as Situation

/** The person answered: commit the answers and fold their questions. */
export function answerQuestions(
  simulator: Simulator,
  answers: Partial<Record<DottedName, Answer>>
): SimulationUpdate {
  return {
    situation: writeToEngine(simulator, situationOf(simulator, answers)),
    foldedSteps: keepRelevantAndFold(
      simulator,
      Object.keys(answers) as DottedName[]
    ),
  }
}

/**
 * Commit answers the person did not give to an asked question: the test
 * derives them, or keeps them aside. Their questions are not folded.
 */
export function commitAnswers(
  simulator: Simulator,
  answers: Partial<Record<DottedName, Answer>>
): SimulationUpdate {
  return {
    situation: writeToEngine(simulator, situationOf(simulator, answers)),
    foldedSteps: keepRelevantAndFold(simulator, []),
  }
}

/** Withdraw an answer. The question stays folded. */
export function clearAnswer(
  simulator: Simulator,
  { question, kind }: { question: DottedName; kind: AnswerKind }
): SimulationUpdate {
  return {
    situation: writeToEngine(
      simulator,
      clearedSituation(
        question,
        kind,
        simulator.everyMosaicChildrenWithParent[question]
      )
    ),
    foldedSteps: keepRelevantAndFold(simulator, [question]),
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
  simulator: Simulator,
  notification: DottedName
): SimulationUpdate {
  return {
    situation: writeToEngine(simulator, { [notification]: 0 }),
    foldedSteps: keepRelevantAndFold(simulator, []),
  }
}
