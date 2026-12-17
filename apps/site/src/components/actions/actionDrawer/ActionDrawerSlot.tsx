import { ActionDetails } from '@/components/actions/pages/actionDetails/ActionDetails'
import { getLocale } from '@/helpers/getLocale'
import i18nConfig from '@/i18nConfig'
import { getPersonalizedActionDetails } from '@/services/actions/get-personalized-action-details'
import CommitToActionButton from '../highlightedActionCard/CommitToActionButton'
import type { ActionFrom } from '../types/actions'
import ActionDrawer from './ActionDrawer'
import { ACTION_DRAWER_SEARCH_PARAM } from './constants'

interface Props {
  searchParams: URLSearchParams
  from?: ActionFrom
}

export default async function ActionDrawerSlot({ searchParams, from }: Props) {
  const slug = searchParams.get(ACTION_DRAWER_SEARCH_PARAM)

  if (!slug) return null

  const locale = await getLocale()

  // Catalogues can list actions that are not translated in the page locale
  const actionDetails =
    (await getPersonalizedActionDetails(slug, locale)) ??
    (await getPersonalizedActionDetails(slug, i18nConfig.defaultLocale))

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
            from="action_details_modal"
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
      />
    </ActionDrawer>
  )
}
