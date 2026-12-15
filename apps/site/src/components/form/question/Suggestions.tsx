'use client'

import { captureClickSuggestion } from '@/constants/tracking/trackers'
import { baseClassNames, sizeClassNames } from '@/design-system/buttons/Button'
import Emoji from '@/design-system/utils/Emoji'
import {
  getBgCategoryColor,
  getBorderCategoryColor,
  getCategoryFocusRingClassName,
  getHoverBgCategoryColor,
  getHoverBorderCategoryColor,
  getTextCategoryColor,
} from '@/helpers/getCategoryColorClass'
import { useAnswerDrafts } from '@/providers/simulator/SimulatorProvider'
import { useFormFlow } from '@/providers/form/FormFlowProvider'
import { trackEvent } from '@/utils/analytics/trackEvent'
import { capitalizeString } from '@/utils/capitalizeString'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Suggestion } from '@nosgestesclimat/simulator'
import { cn } from 'cn'

interface Props {
  question: DottedName
  suggestions: Suggestion[]
}

export default function Suggestions({ question, suggestions }: Props) {
  const { applySuggestion } = useAnswerDrafts()

  const { currentCategory } = useFormFlow()

  if (!suggestions?.length) return

  return (
    <div className="mb-6 flex flex-wrap justify-start gap-x-2 gap-y-2.5">
      {suggestions.map((suggestion) => (
        <button
          key={suggestion.label}
          data-testid={`suggestion-${suggestion.value}`}
          className={cn(
            baseClassNames,
            getBgCategoryColor(currentCategory, '200'),
            getBorderCategoryColor(currentCategory, '200'),
            getTextCategoryColor(currentCategory, '900'),
            getHoverBgCategoryColor(currentCategory, '300'),
            getHoverBorderCategoryColor(currentCategory, '300'),
            getCategoryFocusRingClassName(currentCategory ?? ''),
            `${sizeClassNames.xs} ${sizeClassNames.sm
              .split(' ')
              .map((className) => `md:${className}`)
              .join(' ')}`
          )}
          onClick={() => {
            trackEvent(
              // We only send suggestion value for non mosaic questions
              captureClickSuggestion({
                question,
                answer:
                  typeof suggestion.value !== 'object' && suggestion.value,
                label: suggestion.label,
              })
            )
            applySuggestion(question, suggestion.label)
          }}
          aria-label={suggestion.label}>
          <Emoji className="flex items-center gap-1 leading-none">
            {capitalizeString(suggestion.label)}
          </Emoji>
        </button>
      ))}
    </div>
  )
}
