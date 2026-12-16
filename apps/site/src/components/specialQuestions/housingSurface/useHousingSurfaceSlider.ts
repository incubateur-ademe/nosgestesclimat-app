'use client'

import { captureHousingSurfaceAnswer } from '@/constants/tracking/trackers'
import type { SliderNumberInputSource } from '@/design-system/inputs/SliderNumberInput'
import useAnswerDraft from '@/hooks/simulation/useAnswerDraft'
import useQuestion from '@/hooks/simulation/useQuestion'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useCallback, useState } from 'react'

const SURFACE_SLIDER_ID = 'housing-surface-slider'
const SURFACE_SLIDER_MIN = 0
const SURFACE_SLIDER_MAX = 300
const SURFACE_INPUT_MAX = 999
const SURFACE_UNIT = 'm²'
const SURFACE_THRESHOLDS = {
  studioBelow: 30,
  twoRoomsBelow: 50,
  threeRoomsBelow: 70,
  fourRoomsBelow: 100,
} as const

export function useHousingSurfaceSlider(question: DottedName) {
  const { t } = useClientTranslation()

  const { value } = useQuestion(question)
  const answerDraft = useAnswerDraft(question)

  const [surface, setSurface] = useState<number | null>(() => {
    const initialSurface =
      answerDraft?.kind === 'number' && answerDraft.value !== undefined
        ? answerDraft.value
        : value

    return typeof initialSurface === 'number'
      ? clampSurface(initialSurface)
      : null
  })

  const handleValueCommit = useCallback(
    (nextSurface: number, source: SliderNumberInputSource) => {
      setSurface(nextSurface)
      if (answerDraft?.kind === 'number') {
        answerDraft.onChange(nextSurface)
      }
      trackEvent(
        captureHousingSurfaceAnswer({
          question,
          answer: nextSurface,
          inputMethod: source,
        })
      )
    },
    [answerDraft, question]
  )

  const hintLabels: Record<HintKey, string> = {
    studio: t(
      'simulator.customQuestions.housingSurface.hint.studio',
      'une pièce environ (studio)'
    ),
    twoRooms: t(
      'simulator.customQuestions.housingSurface.hint.twoRooms',
      'environ un 2 pièces (1 chambre)'
    ),
    threeRooms: t(
      'simulator.customQuestions.housingSurface.hint.threeRooms',
      'environ un 3 pièces (2 chambres)'
    ),
    fourRooms: t(
      'simulator.customQuestions.housingSurface.hint.fourRooms',
      'environ un 4 pièces (3 chambres)'
    ),
    fiveRooms: t(
      'simulator.customQuestions.housingSurface.hint.fiveRooms',
      'Plus de 5 pièces (4 chambres)'
    ),
  }

  return {
    id: SURFACE_SLIDER_ID,
    value: surface,
    min: SURFACE_SLIDER_MIN,
    max: SURFACE_SLIDER_MAX,
    inputMax: SURFACE_INPUT_MAX,
    unit: SURFACE_UNIT,
    instructionLabel: t(
      'simulator.customQuestions.housingSurface.instruction',
      'Utilisez le curseur ou saisissez une valeur :'
    ),
    hint: surface === null ? undefined : hintLabels[getHintKey(surface)],
    minLabel: `${SURFACE_SLIDER_MIN} ${SURFACE_UNIT}`,
    maxLabel: `${SURFACE_SLIDER_MAX} ${SURFACE_UNIT}`,
    inputTestId: question,
    inputError: t(
      'simulator.customQuestions.housingSurface.inputError',
      'Saisir un nombre entier entre {{min}} et {{max}} m²',
      { min: SURFACE_SLIDER_MIN, max: SURFACE_INPUT_MAX }
    ),
    onValueChange: (value: number | null) => setSurface(value),
    onValueCommit: handleValueCommit,
  }
}

type HintKey = 'studio' | 'twoRooms' | 'threeRooms' | 'fourRooms' | 'fiveRooms'

function getHintKey(surface: number): HintKey {
  if (surface < SURFACE_THRESHOLDS.studioBelow) return 'studio'
  if (surface < SURFACE_THRESHOLDS.twoRoomsBelow) return 'twoRooms'
  if (surface < SURFACE_THRESHOLDS.threeRoomsBelow) return 'threeRooms'
  if (surface < SURFACE_THRESHOLDS.fourRoomsBelow) return 'fourRooms'
  return 'fiveRooms'
}

/**
 * Rounds to a whole square metre and clamps to the text input bounds.
 */
function clampSurface(surface: number): number {
  return Math.min(
    SURFACE_INPUT_MAX,
    Math.max(SURFACE_SLIDER_MIN, Math.round(surface))
  )
}
