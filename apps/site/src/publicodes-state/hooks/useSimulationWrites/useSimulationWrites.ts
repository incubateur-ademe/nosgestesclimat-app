'use client'

import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { QuestionState, StateKind } from '@nosgestesclimat/simulator'
import useSimulator from '../useSimulator/useSimulator'
import useUser from '../useUser/useUser'

/** The only way the app writes answers into the simulation. */
export default function useSimulationWrites() {
  const simulator = useSimulator()
  const { updateCurrentSimulation } = useUser()

  // The simulator owns the truth; React state mirrors it for the readers.
  const sync = () =>
    updateCurrentSimulation({
      situation: simulator.situation,
      foldedSteps: () => simulator.foldedSteps,
    })

  return {
    commit: (question: DottedName, state: QuestionState, fold = true) => {
      simulator.commit(question, state, fold)
      sync()
    },
    commitSuggestion: (question: DottedName, label: string) => {
      simulator.commitSuggestion(question, label)
      sync()
    },
    clear: (question: DottedName, kind: StateKind) => {
      simulator.clear(question, kind)
      sync()
    },
    fold: (questions: DottedName[]) => {
      simulator.fold(questions)
      sync()
    },
    dismissNotification: (notification: DottedName) => {
      simulator.dismissNotification(notification)
      sync()
    },
  }
}
