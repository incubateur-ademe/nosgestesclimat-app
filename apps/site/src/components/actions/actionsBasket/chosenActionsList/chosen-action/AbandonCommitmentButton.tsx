'use client'

import CloseIcon from '@/components/icons/Close'
import Loader from '@/design-system/layout/Loader'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/design-system/shadcn/tooltip'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { ActionTrackingContext } from '@/utils/analytics/trackUniqueEvent'
import type { PersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import { useActionCommitment } from '../../../highlightedActionCard/commitToActionButton/useActionCommitment'

interface Props {
  action: PersonalizedAction
  trackingContext: ActionTrackingContext
}

export default function AbandonCommitmentButton({
  action,
  trackingContext,
}: Props) {
  const { abandonActionCommitment, isPending } = useActionCommitment(
    action,
    trackingContext
  )

  const { t } = useClientTranslation()

  const label = t(
    'actions.plan.abandonCommitment.button.ariaLabel',
    "Retirer l'action de votre sélection"
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          className="flex"
          aria-label={label}
          onClick={abandonActionCommitment}>
          {isPending ? (
            <div className="size-5">
              <Loader size="sm" color="dark" />
            </div>
          ) : (
            <CloseIcon className="size-5 fill-slate-600 transition-all hover:fill-slate-700 active:scale-90" />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="left">{label}</TooltipContent>
    </Tooltip>
  )
}
