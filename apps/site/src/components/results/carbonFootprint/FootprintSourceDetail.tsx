'use client'

import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { Locale } from '@/i18nConfig'
import { captureUniqueSessionActionEvent } from '@/utils/analytics/trackUniqueEvent'
import type { PersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { cn } from 'cn'
import { useEffect, useId, useState, type ReactNode } from 'react'
import FootprintSourceEquivalence from './FootprintSourceEquivalence'
import FootprintSourceMarkdown from './FootprintSourceMarkdown'

export type FootprintSourceEntry = FootprintSources['sources'][number]

/** Each action's card, rendered on the server, by action id */
export type ActionCards = Record<string, ReactNode>

interface Props {
  entry: FootprintSourceEntry
  locale: Locale
  actionCards: ActionCards
}

/** An opened footprint source: two columns on desktop, stacked on mobile */
export default function FootprintSourceDetail({
  entry,
  locale,
  actionCards,
}: Props) {
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-10">
      <ImpactColumn entry={entry} locale={locale} />
      <SolutionsColumn entry={entry} actionCards={actionCards} />
    </div>
  )
}

/**
 * Why the source weighs what it weighs. On mobile, the text sits behind « Voir
 * plus » when an equivalence already makes the point.
 */
function ImpactColumn({
  entry: { source, equivalence },
  locale,
}: {
  entry: FootprintSourceEntry
  locale: Locale
}) {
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

const DEFAULT_ACTIONS_COUNT = 2

/**
 * What the participant can do about it: the first actions, then the others on
 * demand. Mounted only while the source is open, so reopening shows the first
 * ones again.
 */
function SolutionsColumn({
  entry: { source, actions, introText },
  actionCards,
}: {
  entry: FootprintSourceEntry
  actionCards: ActionCards
}) {
  const { t } = useClientTranslation()

  const [areAllActionsShown, setAreAllActionsShown] = useState(false)
  const titleId = useId()
  const listId = useId()

  const hiddenCount = actions.length - DEFAULT_ACTIONS_COUNT
  const shownActions = areAllActionsShown
    ? actions
    : actions.slice(0, DEFAULT_ACTIONS_COUNT)

  return (
    <div className="flex flex-col gap-4">
      <h3 id={titleId} className="text-lg leading-tight font-bold">
        {source.solutions.title}
      </h3>

      {introText && (
        <FootprintSourceMarkdown>{introText}</FootprintSourceMarkdown>
      )}

      {shownActions.length > 0 && (
        <ul
          id={listId}
          aria-labelledby={titleId}
          className="flex flex-col gap-3">
          {shownActions.map((action) => (
            <li key={action.id}>
              <ActionDisplayedTracker action={action} />
              {actionCards[action.id]}
            </li>
          ))}
        </ul>
      )}

      {hiddenCount > 0 && (
        <button
          type="button"
          aria-controls={listId}
          aria-expanded={areAllActionsShown}
          onClick={() => setAreAllActionsShown(!areAllActionsShown)}
          className="text-primary-700 focus-visible:ring-primary-700 self-start rounded-full text-sm font-bold underline focus:outline-hidden focus-visible:ring-2">
          {areAllActionsShown
            ? t('results.footprintSources.solutions.hideActions', 'Masquer')
            : t(
                'results.footprintSources.solutions.showActions',
                'Voir {{count}} autre(s) action(s)',
                { count: hiddenCount }
              )}
        </button>
      )}
    </div>
  )
}

/**
 * Sends `action displayed` once the card is rendered, without waiting for the
 * action pages experiments, which don't run on the results page.
 */
function ActionDisplayedTracker({ action }: { action: PersonalizedAction }) {
  const {
    trackingId,
    theme: { trackingId: themeTrackingId },
  } = action
  const impact = action.assessment?.impact

  useEffect(() => {
    captureUniqueSessionActionEvent({
      eventName: 'action displayed',
      actionTrackingId: trackingId,
      actionThemeTrackingId: themeTrackingId,
      co2PotentialInKg: impact,
    })
  }, [trackingId, themeTrackingId, impact])

  return null
}
