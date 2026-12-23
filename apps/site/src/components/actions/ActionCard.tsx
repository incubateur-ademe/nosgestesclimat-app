import ArrowNarrowRightIcon from '@/components/icons/ArrowNarrowRightIcon'
import Link from '@/components/Link'
import { getActionHref } from '@/helpers/actions/getActionHref'
import type { Theme } from '@/types/themes'
import type {
  ActionEventSource,
  ActionTrackingContext,
} from '@/utils/analytics/trackUniqueEvent'
import type { AssessmentStatus } from '@nosgestesclimat/core/features/actions/services/get-personalized-actions-catalogue.service'
import type { MaybePersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import { cn } from 'cn'
import Trans from '../translation/trans/TransServer'
import styles from './actionCard/ActionCard.module.css'
import { rankToEmoji } from './actionCard/rankToEmoji'
import ActionTracker from './ActionTracker'
import CommitToActionButton from './highlightedActionCard/CommitToActionButton'
import { ImpactTag } from './ImpactTag'
import { ThemeBadge } from './ThemeBadge'
import type { ActionFrom } from './types/actions'

const classesByTheme: Record<Theme['key'], string> = {
  transport:
    'border-transport-200 border-t-transport-400! hover:border-transport-300 focus-within:border-transport-300',
  food: 'border-alimentation-200 border-t-alimentation-400! hover:border-alimentation-300 focus-within:border-alimentation-300',
  housing:
    'border-logement-200 border-t-logement-400! hover:border-logement-300 focus-within:border-logement-300',
  misc: 'border-divers-200 border-t-divers-400! hover:border-divers-300 focus-within:border-divers-300',
  societal_services:
    'border-servicessocietaux-200 border-t-servicessocietaux-400! hover:border-servicessocietaux-300 focus-within:border-servicessocietaux-300',
}

export interface ActionCardProps extends React.ComponentPropsWithoutRef<'article'> {
  action: MaybePersonalizedAction
  withThemeBadge?: boolean
  assessmentStatus?: AssessmentStatus | null
  rank?: number
  from?: ActionFrom
  source?: ActionEventSource
  trackingContext: ActionTrackingContext
}

export default async function ActionCard({
  action,
  className,
  withThemeBadge = true,
  assessmentStatus,
  rank,
  from,
  source,
  trackingContext,
  ...props
}: ActionCardProps) {
  const rankEmoji = rankToEmoji(rank)

  const href = await getActionHref({
    from,
    action,
  })

  return (
    <article
      {...props}
      className={cn(
        `relative flex min-h-38 flex-col gap-6 rounded-lg border border-t-8 bg-white`,
        'translate-y-0 transition-[box-shadow_border-color_transform] duration-300 ease-out',
        'hover:-translate-y-0.5 hover:shadow-sm',
        'focus-within:-translate-y-0.5 focus-within:shadow-sm',
        classesByTheme[action.theme.key],
        className
      )}>
      {source !== 'cross-sell' ? (
        <ActionTracker
          eventName="displayed"
          action={action}
          trackingContext={trackingContext}
        />
      ) : null}

      <div className="flex grow flex-col gap-2 p-2">
        {rankEmoji || withThemeBadge ? (
          <div className="flex items-center">
            {rankEmoji ? <span className="">{rankEmoji}</span> : null}
            {withThemeBadge ? <ThemeBadge theme={action.theme} /> : null}
          </div>
        ) : null}
        <div className="grow">
          <h3 className="mb-2 text-base/normal font-bold">{action.title}</h3>

          {action.assessment ? (
            <ImpactTag
              impact={action.assessment.impact}
              assessmentStatus={assessmentStatus}
            />
          ) : null}
        </div>
      </div>

      {!action.assessment && (
        <div className="border-t border-slate-100 p-4">
          <span
            aria-hidden="true"
            className="text-primary-700 flex items-center text-sm/normal font-bold">
            <Trans
              i18nKey="actions.components.actionCard.link"
              values={{ actionTitle: action.title }}>
              Voir l'action
              <span className="sr-only"> "{'{{actionTitle}}'}"</span>
            </Trans>
            <ArrowNarrowRightIcon className="ml-1 h-2.5" />
          </span>
        </div>
      )}

      <Link
        href={href}
        data-action-slug={action.slug}
        className={cn(
          'focus-visible:inset-ring-primary-700 absolute -inset-px -top-2 z-10 rounded-lg',
          styles.actionLink
        )}>
        <span className="sr-only">
          <Trans
            i18nKey="actions.components.actionCard.link"
            values={{ actionTitle: action.title }}>
            Voir l'action
            <span className="sr-only"> "{'{{actionTitle}}'}"</span>
          </Trans>
        </span>
      </Link>

      {action.assessment && (
        <div className="z-20 border-t border-slate-100 p-2">
          <CommitToActionButton
            className="w-full md:w-full"
            action={action}
            trackingContext={trackingContext}
          />
        </div>
      )}
    </article>
  )
}
