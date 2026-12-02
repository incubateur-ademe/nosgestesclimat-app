'use client'

import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer, AnswerKind } from '@nosgestesclimat/simulator'
import {
  answerQuestions,
  clearAnswer,
  commitAnswers,
  dismissNotification,
  foldQuestions,
  type SimulationUpdate,
  type WriteContext,
} from '@nosgestesclimat/simulator'
import { useMemo } from 'react'
import useEngine from '../useEngine/useEngine'
import useUser from '../useUser/useUser'

type Answers = Partial<Record<DottedName, Answer>>

/** The only way the app writes answers into the simulation. */
export default function useSimulationWrites() {
  const {
    engine,
    safeEvaluate,
    rawMissingVariables,
    everyMosaicChildrenWithParent,
  } = useEngine()
  const { updateCurrentSimulation } = useUser()

  return useMemo(() => {
    // No engine on the server: there is nothing to write into.
    const ctx: WriteContext | undefined = engine && {
      engine,
      safeEvaluate,
      rawMissingVariables,
      everyMosaicChildrenWithParent,
    }
    const apply = (write: (ctx: WriteContext) => SimulationUpdate) => {
      if (ctx) updateCurrentSimulation(write(ctx))
    }

    return {
      answerQuestions: (answers: Answers) =>
        apply((ctx) => answerQuestions(ctx, answers)),
      commitAnswers: (answers: Answers) =>
        apply((ctx) => commitAnswers(ctx, answers)),
      clearAnswer: (question: DottedName, kind: AnswerKind) =>
        apply((ctx) => clearAnswer(ctx, { question, kind })),
      foldQuestions: (questions: DottedName[]) =>
        updateCurrentSimulation(foldQuestions(questions)),
      dismissNotification: (notification: DottedName) =>
        apply((ctx) => dismissNotification(ctx, notification)),
    }
  }, [
    engine,
    safeEvaluate,
    rawMissingVariables,
    everyMosaicChildrenWithParent,
    updateCurrentSimulation,
  ])
}
