import ButtonLinkServer from '@/design-system/buttons/ButtonLinkServer'
import Link from '@/design-system/links/Link'
import { getActionHref } from '@/helpers/actions/getActionHref'
import type { ActionTrackingContext } from '@/utils/analytics/trackUniqueEvent'
import type { MaybePersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import { cn } from 'cn'
import ArrowNarrowRightIcon from '../icons/ArrowNarrowRightIcon'
import Trans from '../translation/trans/TransServer'
import ActionTracker from './ActionTracker'
import { ImpactTag } from './ImpactTag'
import CommitToActionButton from './highlightedActionCard/CommitToActionButton'
import ImpactSection from './highlightedActionCard/ImpactSection'
import { classesByTheme } from './highlightedActionCard/impactSection/classes-by-theme'
import type { ActionCatalogueContext, ActionFrom } from './types/actions'

export interface HighlightedActionCardProps extends React.ComponentPropsWithoutRef<'article'> {
  action: MaybePersonalizedAction
  rank?: number
  from?: ActionFrom
  actionCatalogueContext: ActionCatalogueContext
  trackingContext: ActionTrackingContext
}

export default async function HighlightedActionCard({
  action,
  className,

  rank,
  from,
  actionCatalogueContext,
  trackingContext,
  ...props
}: HighlightedActionCardProps) {
  const classes = classesByTheme[action.theme.key]

  const href = await getActionHref({
    from,
    action,
  })

  const description = action.metadata.description

  return (
    <article
      {...props}
      className={cn(
        'relative flex flex-col rounded-lg border border-l-8 bg-white md:flex-row',
        classes.card,
        className
      )}>
      <ActionTracker
        eventName="displayed"
        action={action}
        trackingContext={trackingContext}
      />

      <RankTag rank={rank} />

      <div className="flex flex-1 flex-col gap-3 px-5 pt-7 pb-5 md:px-6">
        <div className="flex flex-col gap-2">
          <h3 className="mb-0 text-base/snug font-bold">
            <Link
              href={href}
              data-action-slug={action.slug}
              prefetch={true}
              className="text-inherit no-underline hover:underline">
              {action.title}
            </Link>
          </h3>
          {description ? (
            <p className="mb-0 line-clamp-2 max-w-[80ch] text-base/normal text-slate-600">
              {description}
            </p>
          ) : null}
        </div>

        {action.assessment ? (
          <ImpactTag
            impact={action.assessment.impact}
            assessmentStatus={actionCatalogueContext.assessmentStatus}
            variant="tinted"
            className="self-start md:hidden"
          />
        ) : null}

        <div className="flex flex-row flex-wrap items-stretch gap-3 pt-1">
          <ButtonLinkServer
            href={href}
            data-action-slug={action.slug}
            prefetch={true}
            size="sm"
            className="h-12 gap-2 px-6">
            <Trans i18nKey="actions.components.actionCard.highlighted.shortLink">
              Voir
            </Trans>
            {/* The three cards share the same visible label, so name the
                action for screen readers reaching the link out of context. */}
            <span className="sr-only">{` "${action.title}"`}</span>
            <ArrowNarrowRightIcon />
          </ButtonLinkServer>

          {action.assessment && (
            <CommitToActionButton
              action={action}
              className="md:w-auto"
              trackingContext={trackingContext}
            />
          )}
        </div>
      </div>

      <ImpactSection
        key="desktop"
        themeKey={action.theme.key}
        assessment={action.assessment}
        actionCatalogueContext={actionCatalogueContext}
        className="hidden md:flex md:w-60 md:rounded-r-lg"
      />
    </article>
  )
}

function RankTag({ rank }: { rank?: number }) {
  const label = rank
    ? [
        <Trans
          key={1}
          i18nKey="actions.components.actionCard.highlighted.rank.first">
          1re action
        </Trans>,
        <Trans
          key={2}
          i18nKey="actions.components.actionCard.highlighted.rank.second">
          2e action
        </Trans>,
        <Trans
          key={3}
          i18nKey="actions.components.actionCard.highlighted.rank.third">
          3e action
        </Trans>,
      ][rank - 1]
    : undefined

  if (!label) {
    return null
  }

  return (
    <span
      aria-hidden="true"
      className="border-primary-700 text-primary-700 absolute top-0 left-4 -translate-y-1/2 rounded-full border-2 bg-white px-3 py-1 text-sm leading-4! font-bold whitespace-nowrap">
      {label}
    </span>
  )
}
