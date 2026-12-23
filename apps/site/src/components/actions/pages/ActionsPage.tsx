import type { DefaultPageProps } from '@/types'
import type { Theme } from '@/types/themes'
import type { ActionTrackingContext } from '@/utils/analytics/trackUniqueEvent'
import type { AssessmentStatus } from '@nosgestesclimat/core/features/actions/services/get-personalized-actions-catalogue.service'
import type {
  ActionPlan,
  MaybePersonalizedAction,
} from '@nosgestesclimat/core/features/actions/types/action'
import { cn } from 'cn'
import { Suspense } from 'react'
import Trans from '../../translation/trans/TransServer'
import ActionDrawerLinkInterceptor from '../actionDrawer/ActionDrawerLinkInterceptor'
import ActionDrawerSlot from '../actionDrawer/ActionDrawerSlot'
import ActionPlanLinks from '../ActionPlanLinks'
import ActionsBasket from '../ActionsBasket'
import HighestImpactActionsSection from '../HighestImpactActionsSection'
import ThemeSection from '../ThemeSection'
import type { ActionFrom } from '../types/actions'

/** ActionsPage only renders on the catalogue routes. */
const CATALOGUE_TRACKING_CONTEXT: ActionTrackingContext = {
  from: 'actions_catalogue_page',
  displayMode: 'page',
}

/** The action details drawer opens over the catalogues. */
const DRAWER_TRACKING_CONTEXT: ActionTrackingContext = {
  from: 'actions_catalogue_page',
  displayMode: 'modal',
}

interface ActionsPageProps extends Omit<
  React.ComponentPropsWithoutRef<'div'>,
  'title'
> {
  title: React.ReactNode
  description?: React.ReactNode
  isHeaderHidden?: boolean
  otherActionsTitle?: React.ReactNode
  withOtherActionsDescription?: boolean
  cta?: React.ReactNode
  topActions?: MaybePersonalizedAction[]
  themes: Theme[]
  actions: MaybePersonalizedAction[]
  assessmentStatus?: AssessmentStatus | null
  from?: ActionFrom
  /**
   * Total carbon footprint in kg of the user's latest simulation.
   */
  totalFootprint?: number
  plan?: ActionPlan | null
  /** Reads the action to open in the drawer */
  searchParams: DefaultPageProps['searchParams']
}

export default function ActionsPage({
  title,
  description,
  isHeaderHidden,
  otherActionsTitle,
  withOtherActionsDescription = true,
  topActions,
  actions,
  themes,
  className,
  assessmentStatus,
  from,
  totalFootprint,
  plan,
  searchParams,
  ...props
}: ActionsPageProps) {
  const actionsByTheme = Object.groupBy(actions, (action) => action.theme.key)

  return (
    <>
      {plan && <ActionPlanLinks plan={plan} className="mb-8" />}

      <div className={cn(isHeaderHidden && 'sr-only')}>
        <h1 className="mb-0 text-2xl/normal font-medium md:text-4xl/normal">
          {title}
        </h1>
        {description && (
          <p className="w-190 max-w-full text-base/normal md:text-lg/normal">
            {description}
          </p>
        )}
      </div>

      <div className="relative flex items-start gap-10">
        <div
          {...props}
          className={cn(
            'w-full pb-24',
            !isHeaderHidden && 'mt-8',
            plan && 'lg:w-[calc(100%-(320px+40px))]',
            className
          )}>
          {topActions && topActions.length > 0 && (
            <HighestImpactActionsSection
              actions={topActions}
              className="mb-8 md:mb-12"
              from={from}
              actionCatalogueContext={{
                totalFootprint,
                assessmentStatus,
              }}
              trackingContext={CATALOGUE_TRACKING_CONTEXT}
            />
          )}

          <h2 className="mb-0 text-lg leading-tight font-bold">
            {otherActionsTitle ?? (
              <Trans i18nKey="actions.components.themeSections.testWhiteBackground.title">
                Voici d’autres actions qui vous aideront à réduire votre
                empreinte
              </Trans>
            )}
          </h2>
          <p className="mb-4 text-lg/normal md:mb-8">
            {withOtherActionsDescription && (
              <Trans i18nKey="actions.components.themeSections.testWhiteBackground.description">
                À impact variable : des gestes à fort impact aux petit pas.
              </Trans>
            )}
          </p>

          <div className="relative flex max-w-full flex-col gap-5 md:gap-10">
            {themes
              .filter((theme) => {
                const actions = actionsByTheme[theme.key]
                return actions && actions.length > 0
              })
              .map((theme) => {
                return (
                  <ThemeSection
                    key={theme.id}
                    theme={theme}
                    actions={actionsByTheme[theme.key] ?? []}
                    from={from}
                    trackingContext={CATALOGUE_TRACKING_CONTEXT}
                  />
                )
              })}
          </div>
        </div>
        {plan && assessmentStatus && (
          <ActionsBasket
            actions={actions}
            plan={plan}
            assessmentStatus={assessmentStatus}
            trackingContext={CATALOGUE_TRACKING_CONTEXT}
          />
        )}
      </div>

      <ActionDrawerLinkInterceptor />
      <Suspense fallback={null}>
        <ActionDrawerSlot
          searchParams={searchParams}
          from={from}
          trackingContext={DRAWER_TRACKING_CONTEXT}
        />
      </Suspense>
    </>
  )
}
