import { ActionDetails } from '@/components/actions/pages/actionDetails/ActionDetails'
import { getLocale } from '@/helpers/getLocale'
import { getPersonalizedActionDetails } from '@/services/actions/get-personalized-action-details'
import type { DefaultPageProps } from '@/types'
import type { ActionTrackingContext } from '@/utils/analytics/trackUniqueEvent'
import { toSearchParams } from '@/utils/nextjs/toSearchParams'
import CommitToActionButton from '../highlightedActionCard/CommitToActionButton'
import type { ActionFrom } from '../types/actions'
import ActionDrawer from './ActionDrawer'
import { ACTION_DRAWER_SEARCH_PARAM } from './constants'

interface Props {
  // Awaited here, under the catalogue's Suspense boundary, so the catalogue
  // stays prerendered and only the drawer is rendered at request time
  searchParams: DefaultPageProps['searchParams']
  from?: ActionFrom
  trackingContext: ActionTrackingContext
}

export default async function ActionDrawerSlot({
  searchParams,
  from,
  trackingContext,
}: Props) {
  const slug = toSearchParams(await searchParams).get(
    ACTION_DRAWER_SEARCH_PARAM
  )

  if (!slug) return null

  const locale = await getLocale()

  // Catalogues can list actions that are not translated in the page locale
  const actionDetails = await getPersonalizedActionDetails(slug, locale)

  if (!actionDetails) return null

  const { action, otherThemeActions } = actionDetails

  return (
    <ActionDrawer
      // Remount on action change, to scroll back to the top
      key={action.id}
      title={action.title}
      footer={
        action.assessment ? (
          <CommitToActionButton
            action={action}
            trackingContext={trackingContext}
            buttonVariant="filled"
            className="w-full sm:w-72"
          />
        ) : null
      }>
      <ActionDetails
        action={action}
        otherThemeActions={otherThemeActions}
        locale={locale}
        from={from}
        trackingContext={trackingContext}
      />
    </ActionDrawer>
  )
}
