import CommitToActionButton from '@/components/actions/highlightedActionCard/CommitToActionButton'
import BottomBannerWithCTA from '@/design-system/layout/BottomBannerWithCTA'
import type { MaybePersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'

interface Props {
  action: MaybePersonalizedAction
}

export function ActionCommitmentBanner({ action }: Props) {
  if (!action.assessment) return null

  return (
    <BottomBannerWithCTA>
      <CommitToActionButton
        buttonVariant="filled"
        className="w-full sm:w-72"
        action={action}
        trackingContext={{ from: 'action_details_page', displayMode: 'page' }}
      />
    </BottomBannerWithCTA>
  )
}
