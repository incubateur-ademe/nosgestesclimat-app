import type { ActionTrackingContext } from '@/utils/analytics/trackUniqueEvent'
import type { MaybePersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import { cn } from 'cn'
import { useId } from 'react'
import Trans from '../translation/trans/TransServer'
import HighlightedActionCard from './HighlightedActionCard'
import type { ActionCatalogueContext, ActionFrom } from './types/actions'

interface HighestImpactActionsSectionProps extends React.ComponentPropsWithoutRef<'section'> {
  actions: MaybePersonalizedAction[]
  from?: ActionFrom
  actionCatalogueContext: ActionCatalogueContext
  trackingContext: ActionTrackingContext
}

export default function HighestImpactActionsSection({
  actions,
  className,
  from,
  actionCatalogueContext,
  trackingContext,
  ...props
}: HighestImpactActionsSectionProps) {
  const headingId = useId()
  return (
    <section
      {...props}
      aria-labelledby={headingId}
      className={cn('flex flex-col gap-7', className)}>
      <h2 id={headingId} className="mb-0 text-lg leading-tight font-bold">
        <Trans i18nKey="actions.components.highestImpactActionsSection.testWhiteBackground.title">
          Vos 3 actions clés
        </Trans>
      </h2>

      <ol className="flex list-none flex-col gap-8 p-0 md:gap-9">
        {actions.map((action, index) => (
          <li key={action.id}>
            <HighlightedActionCard
              action={action}
              rank={index + 1}
              from={from}
              actionCatalogueContext={actionCatalogueContext}
              trackingContext={trackingContext}
            />
          </li>
        ))}
      </ol>
    </section>
  )
}
