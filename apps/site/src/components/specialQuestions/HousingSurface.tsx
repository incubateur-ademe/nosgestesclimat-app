'use client'

import Question from '@/components/form/Question'
import SliderNumberInput from '@/design-system/inputs/SliderNumberInput'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useHousingSurfaceSlider } from './housingSurface/useHousingSurfaceSlider'

interface Props {
  question: DottedName
}

export default function HousingSurface({ question }: Props) {
  const sliderProps = useHousingSurfaceSlider(question)

  return (
    <Question
      question={question}
      inputOverride={<SliderNumberInput {...sliderProps} />}
      hideDescription
    />
  )
}
