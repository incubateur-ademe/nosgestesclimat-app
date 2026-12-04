'use client'

import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import {
  type Answer,
  type AnswerKind,
  answerQuestions,
  clearAnswer,
  commitAnswers,
  dismissNotification,
  foldQuestions,
  type SimulationUpdate,
  type Simulator,
} from '@nosgestesclimat/simulator'
import { useMemo } from 'react'
import useEngine from '../useEngine/useEngine'
import useUser from '../useUser/useUser'

type Answers = Partial<Record<DottedName, Answer>>

/** The only way the app writes answers into the simulation. */
export default function useSimulationWrites() {
  const simulator = useEngine()
  const { updateCurrentSimulation } = useUser()

  return useMemo(() => {
    // No simulator on the server: there is nothing to write into.
    const apply = (write: (simulator: Simulator) => SimulationUpdate) => {
      if (simulator) updateCurrentSimulation(write(simulator))
    }

    return {
      answerQuestions: (answers: Answers) =>
        apply((simulator) => answerQuestions(simulator, answers)),
      commitAnswers: (answers: Answers) =>
        apply((simulator) => commitAnswers(simulator, answers)),
      clearAnswer: (question: DottedName, kind: AnswerKind) =>
        apply((simulator) => clearAnswer(simulator, { question, kind })),
      foldQuestions: (questions: DottedName[]) =>
        updateCurrentSimulation(foldQuestions(questions)),
      dismissNotification: (notification: DottedName) =>
        apply((simulator) => dismissNotification(simulator, notification)),
    }
  }, [simulator, updateCurrentSimulation])
}
