'use client'

import Trans from '@/components/translation/trans/TransClient'
import Button from '@/design-system/buttons/Button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/design-system/shadcn/tooltip'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { Plane } from 'lucide-react'
import type { Ref } from 'react'

import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

import type { AirplaneTravelRoute } from '../types'

interface AirplaneTravelMinifiedViewProps {
  route: AirplaneTravelRoute
  travel: PartialAirplaneTravel
  editButtonRef?: Ref<HTMLButtonElement>
  onEdit: () => void
  onRemove?: () => void
}

export default function AirplaneTravelMinifiedView({
  route,
  travel,
  editButtonRef,
  onEdit,
  onRemove,
}: AirplaneTravelMinifiedViewProps) {
  const { t } = useClientTranslation()
  const tripTypeLabel =
    travel.type === 'roundTrip'
      ? t('airplaneTravel.type.roundTrip', 'Aller-retour')
      : t('airplaneTravel.type.oneWay', 'Aller simple')
  const routeDirection = t('airplaneTravel.route.direction', 'vers')
  const summaryLabel = t(
    'airplaneTravel.summary',
    '{{tripType}} · {{count}} fois',
    {
      count: travel.count,
      tripType: tripTypeLabel,
    }
  )
  const editLabel = `${t('airplaneTravel.edit', 'Modifier')} ${route.from} ${routeDirection} ${route.to}, ${summaryLabel}`

  return (
    <div className="relative flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between md:gap-12">
      <div className="flex min-w-0 items-center gap-4">
        <span className="bg-primary-200 flex size-12 shrink-0 items-center justify-center rounded-full">
          <Plane aria-hidden="true" className="text-primary-700 size-6" />
        </span>

        <div className="min-w-0">
          <p className="wrap-break-words mb-0 text-lg font-bold">
            <span>{route.from}</span>{' '}
            <span aria-hidden="true" className="font-normal text-slate-700">
              ⇄
            </span>{' '}
            <span className="sr-only">{routeDirection}</span>{' '}
            <span>{route.to}</span>
            <span className="sr-only">,</span>
          </p>
          <p className="text-base text-slate-700">{summaryLabel}</p>
        </div>
      </div>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              ref={editButtonRef}
              type="button"
              data-airplane-travel-edit="true"
              aria-label={editLabel}
              onClick={onEdit}
              className="focus-visible:ring-primary-700 absolute -inset-6 z-10 cursor-pointer rounded-2xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
            />
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={8}>
            {editLabel}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {onRemove ? (
        <div className="relative z-20 flex shrink-0 items-center self-end sm:self-center">
          <Button type="button" variant="link" onClick={onRemove}>
            <Trans i18nKey="airplaneTravel.remove">Supprimer</Trans>
          </Button>
        </div>
      ) : null}
    </div>
  )
}
