'use client'

import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Answer } from '@nosgestesclimat/simulator'
import useRule from '../useRule/useRule'
import useSimulationWrites from '../useSimulationWrites/useSimulationWrites'

/** A question's state and the way to answer it. */
export default function useQuestion(question: DottedName) {
  const rule = useRule(question)
  const { answerQuestions, clearAnswer } = useSimulationWrites()

  return {
    rule,
    answer: (answer: Answer) => answerQuestions({ [question]: answer }),
    clear: () => {
      if (rule.kind && rule.kind !== 'notQuestion')
        clearAnswer(question, rule.kind)
    },
  }
}
