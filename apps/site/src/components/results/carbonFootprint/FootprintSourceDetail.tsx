'use client'

import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { Locale } from '@/i18nConfig'
import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { cn } from 'cn'
import { useId, useState } from 'react'
import FootprintSourceEquivalence from './FootprintSourceEquivalence'
import FootprintSourceMarkdown from './FootprintSourceMarkdown'

export type FootprintSourceEntry = FootprintSources['sources'][number]

interface Props {
  entry: FootprintSourceEntry
  locale: Locale
}

/** An opened footprint source: two columns on desktop, stacked on mobile */
export default function FootprintSourceDetail({ entry, locale }: Props) {
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-10">
      <ImpactColumn entry={entry} locale={locale} />
      <SolutionsColumn entry={entry} />
    </div>
  )
}

/**
 * Why the source weighs what it weighs. On mobile, the text sits behind « Voir
 * plus » when an equivalence already makes the point.
 */
function ImpactColumn({ entry: { source, equivalence }, locale }: Props) {
  const { t } = useClientTranslation()

  const [isTextShown, setIsTextShown] = useState(false)
  const textId = useId()

  const text = (
    <FootprintSourceMarkdown>{source.impact.text}</FootprintSourceMarkdown>
  )

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-lg leading-tight font-bold">{source.impact.title}</h3>
      {equivalence ? (
        <>
          <FootprintSourceEquivalence
            equivalence={equivalence}
            locale={locale}
          />
          <div id={textId} className={cn(!isTextShown && 'max-md:hidden')}>
            {text}
          </div>
          <button
            type="button"
            aria-expanded={isTextShown}
            aria-controls={textId}
            onClick={() => setIsTextShown(!isTextShown)}
            className="text-primary-700 focus-visible:ring-primary-700 self-start rounded-sm text-sm font-bold underline focus:outline-hidden focus-visible:ring-2 md:hidden">
            {isTextShown
              ? t('results.footprintSources.impact.showLess', 'Voir moins')
              : t('results.footprintSources.impact.showMore', 'Voir plus')}
          </button>
        </>
      ) : (
        text
      )}
    </div>
  )
}

/** What the participant can do about it */
function SolutionsColumn({ entry: { source } }: Pick<Props, 'entry'>) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-lg leading-tight font-bold">
        {source.solutions.title}
      </h3>
    </div>
  )
}
