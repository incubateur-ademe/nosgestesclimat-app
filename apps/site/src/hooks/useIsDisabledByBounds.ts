import { useRule, useSimulator } from '@/publicodes-state'
import useQuestion from '@/publicodes-state/hooks/useQuestion/useQuestion'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { isOutOfBounds } from '@nosgestesclimat/simulator'
import { useMemo } from 'react'

/**
 * Determine if the "next" button of the navigation should be disabled because
 * the current numeric value — or one of the numeric mosaic children values —
 * is out of bounds (below its floor or above its ceiling).
 *
 * Each mosaic child has its own `plancher`/`plafond`, so we read them per
 * child (via `safeGetRule`) rather than reusing the parent's ones.
 *
 * Returns both a boolean (`isNextDisabled`) and the list of questions whose
 * bound is exceeded (`overLimitQuestions`), so callers can display a warning
 * per concerned question.
 */
export function useIsDisabledByBounds(question: DottedName): {
  isNextDisabled: boolean
  overLimitQuestions: DottedName[]
} {
  const simulator = useSimulator()

  const { situationValue, plafond, plancher, questionsOfMosaicFromParent } =
    useRule(question)

  const currentQuestion = useQuestion(question)
  const values =
    currentQuestion.kind === 'selectMosaic' ||
    currentQuestion.kind === 'numberMosaic'
      ? currentQuestion.parts
      : {}

  const overLimitQuestions = useMemo(() => {
    const overLimit: DottedName[] = []

    // The question itself
    const ownValue =
      currentQuestion.kind === 'number'
        ? currentQuestion.answer
        : situationValue
    if (
      typeof ownValue === 'number' &&
      isOutOfBounds(ownValue, { plancher, plafond })
    ) {
      overLimit.push(question)
    }

    // Mosaic children
    questionsOfMosaicFromParent.forEach((mosaicQuestion) => {
      const mosaicQuestionValue = values[mosaicQuestion]
      if (typeof mosaicQuestionValue !== 'number') {
        return
      }

      const { plancher, plafond } = simulator.getQuestion(mosaicQuestion)
      if (isOutOfBounds(mosaicQuestionValue, { plancher, plafond })) {
        overLimit.push(mosaicQuestion)
      }
    })

    return overLimit
  }, [
    situationValue,
    currentQuestion,
    plancher,
    plafond,
    question,
    questionsOfMosaicFromParent,
    values,
    simulator,
  ])

  const isNextDisabled = overLimitQuestions.length > 0

  return {
    isNextDisabled,
    overLimitQuestions,
  }
}
