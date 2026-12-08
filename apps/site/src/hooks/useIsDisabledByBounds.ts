import { useRule, useSimulator } from '@/publicodes-state'
import useQuestion from '@/publicodes-state/hooks/useQuestion/useQuestion'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { getRuleBounds, isOutOfBounds } from '@nosgestesclimat/simulator'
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
  const { getRule } = useSimulator()

  const { situationValue, plafond, plancher, questionsOfMosaicFromParent } =
    useRule(question)

  const { ops } = useQuestion(question)
  const values =
    ops && (ops.kind === 'selectMosaic' || ops.kind === 'numberMosaic')
      ? ops.parts
      : {}

  const overLimitQuestions = useMemo(() => {
    const overLimit: DottedName[] = []

    // The question itself
    const ownValue = ops?.kind === 'number' ? ops.value : situationValue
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

      const mosaicRule = getRule(mosaicQuestion)
      if (!mosaicRule) {
        return
      }

      if (isOutOfBounds(mosaicQuestionValue, getRuleBounds(mosaicRule))) {
        overLimit.push(mosaicQuestion)
      }
    })

    return overLimit
  }, [
    situationValue,
    ops,
    plancher,
    plafond,
    question,
    questionsOfMosaicFromParent,
    values,
    getRule,
  ])

  const isNextDisabled = overLimitQuestions.length > 0

  return {
    isNextDisabled,
    overLimitQuestions,
  }
}
