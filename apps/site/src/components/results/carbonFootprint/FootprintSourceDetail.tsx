'use client'

import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { Locale } from '@/i18nConfig'
import {
  captureUniqueSessionActionEvent,
  type ActionTrackingContext,
} from '@/utils/analytics/trackUniqueEvent'
import type { PersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { cn } from 'cn'
import { Globe, Sprout, type LucideIcon } from 'lucide-react'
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
  trackingContext: ActionTrackingContext
}

/** An opened footprint source: two columns on desktop, stacked on mobile */
export default function FootprintSourceDetail({
  entry,
  locale,
  actionCards,
  trackingContext,
}: Props) {
  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-6">
      <ImpactColumn entry={entry} locale={locale} />
      <SolutionsColumn
        entry={entry}
        actionCards={actionCards}
        trackingContext={trackingContext}
      />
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
    <Column className="p-4 md:p-7">
      <ColumnTitle icon={Globe} iconClassName="bg-primary-100 text-primary-700">
        {source.impact.title}
      </ColumnTitle>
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
            onClick={() => setIsTextShown((prev) => !prev)}
            className="text-primary-700 focus-visible:ring-primary-700 self-start text-sm font-bold underline focus:outline-hidden focus-visible:ring-2 md:hidden">
            {isTextShown
              ? t('results.footprintSources.impact.showLess', 'Voir moins')
              : t('results.footprintSources.impact.showMore', 'Voir plus')}
          </button>
        </>
      ) : (
        text
      )}
    </Column>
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
  trackingContext,
}: {
  entry: FootprintSourceEntry
  actionCards: ActionCards
  trackingContext: ActionTrackingContext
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
    <Column className="px-4 py-5 md:p-7">
      <ColumnTitle
        id={titleId}
        icon={Sprout}
        iconClassName="bg-logement-100 text-logement-800">
        {source.solutions.title}
      </ColumnTitle>

      {introText && (
        <div className="-mt-1.5">
          <FootprintSourceMarkdown>{introText}</FootprintSourceMarkdown>
        </div>
      )}

      {shownActions.length > 0 && (
        <ul
          id={listId}
          aria-labelledby={titleId}
          className="flex flex-col gap-4">
          {shownActions.map((action) => (
            <li key={action.id}>
              <ActionDisplayedTracker
                action={action}
                trackingContext={trackingContext}
              />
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
          onClick={() => setAreAllActionsShown((prev) => !prev)}
          className="text-primary-700 focus-visible:ring-primary-700 self-start text-sm font-bold underline focus:outline-hidden focus-visible:ring-2">
          {areAllActionsShown
            ? t('results.footprintSources.solutions.hideActions', 'Masquer')
            : t(
                'results.footprintSources.solutions.showActions',
                'Voir {{count}} autre(s) action(s)',
                { count: hiddenCount }
              )}
        </button>
      )}
    </Column>
  )
}

/** A white card, one per column */
function Column({
  className,
  children,
}: {
  className: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'border-primary-100 flex flex-col gap-4 rounded-xl border bg-white text-sm',
        className
      )}>
      {children}
    </div>
  )
}

function ColumnTitle({
  id,
  icon: Icon,
  iconClassName,
  children,
}: {
  id?: string
  icon: LucideIcon
  iconClassName: string
  children: ReactNode
}) {
  return (
    <h3
      id={id}
      className="mb-0 flex items-center gap-3 text-base leading-tight font-bold">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-full',
          iconClassName
        )}>
        <Icon className="size-5" />
      </span>
      {children}
    </h3>
  )
}

/**
 * Sends `action displayed` once the card is rendered, without waiting for the
 * action pages experiments, which don't run on the results page.
 */
function ActionDisplayedTracker({
  action,
  trackingContext,
}: {
  action: PersonalizedAction
  trackingContext: ActionTrackingContext
}) {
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
      from: trackingContext.from,
      displayMode: trackingContext.displayMode,
    })
  }, [
    trackingId,
    themeTrackingId,
    impact,
    trackingContext.from,
    trackingContext.displayMode,
  ])

  return null
}
