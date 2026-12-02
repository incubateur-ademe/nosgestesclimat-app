import { useMosaicState } from '@/components/form/question/mosaic/useMosaicState'
import { useEngine, useRule } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { getRuleBounds } from '@nosgestesclimat/simulator/bounds'
import getValueIsOverFloorOrCeiling from '@nosgestesclimat/simulator/getValueIsOverFloorOrCeiling'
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
  const { safeGetRule } = useEngine()

  const { situationValue, plafond, plancher, questionsOfMosaicFromParent } =
    useRule(question)

  const { values } = useMosaicState({
    questionsOfMosaic: questionsOfMosaicFromParent,
    question,
  })

  /**
   * Return `true` when the value is out of bounds (below its floor or above
   * its ceiling), `false` otherwise.
   */
  const isOverLimit = ({
    value,
    plancher,
    plafond,
  }: {
    value: number
    plancher: number
    plafond: number
  }): boolean => {
    const { isBelowFloor, isOverCeiling } = getValueIsOverFloorOrCeiling({
      value,
      plancher,
      plafond,
    })

    return isBelowFloor || isOverCeiling
  }

  const overLimitQuestions = useMemo(() => {
    const overLimit: DottedName[] = []

    // The question itself
    if (
      typeof situationValue === 'number' &&
      isOverLimit({
        value: situationValue,
        plancher,
        plafond,
      })
    ) {
      overLimit.push(question)
    }

    // Mosaic children
    questionsOfMosaicFromParent.forEach((mosaicQuestion) => {
      const mosaicQuestionValue = values[mosaicQuestion]
      if (typeof mosaicQuestionValue !== 'number') {
        return
      }

      const mosaicRule = safeGetRule(mosaicQuestion)
      if (!mosaicRule) {
        return
      }

      if (
        isOverLimit({
          value: mosaicQuestionValue,
          ...getRuleBounds(mosaicRule),
        })
      ) {
        overLimit.push(mosaicQuestion)
      }
    })

    return overLimit
  }, [
    situationValue,
    plancher,
    plafond,
    question,
    questionsOfMosaicFromParent,
    values,
    safeGetRule,
  ])

  const isNextDisabled = overLimitQuestions.length > 0

  return {
    isNextDisabled,
    overLimitQuestions,
  }
}
