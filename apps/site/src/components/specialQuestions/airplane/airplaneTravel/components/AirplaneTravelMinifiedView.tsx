'use client'

import Button from '@/design-system/buttons/Button'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { Plane } from 'lucide-react'
import { useId } from 'react'

import type { AirplaneTravelData, AirplaneTravelRoute } from '../types'

interface AirplaneTravelMinifiedViewProps {
  route: AirplaneTravelRoute
  travel: AirplaneTravelData
  onEdit: () => void
  onRemove: () => void
}

export default function AirplaneTravelMinifiedView({
  route,
  travel,
  onEdit,
  onRemove,
}: AirplaneTravelMinifiedViewProps) {
  const { t } = useClientTranslation()
  const id = useId()
  const tripTypeLabel =
    travel.type === 'roundTrip'
      ? t('airplaneTravel.type.roundTrip', 'Aller-retour')
      : t('airplaneTravel.type.oneWay', 'Aller simple')
  const subtitle = t(
    'airplaneTravel.summary',
    '{{tripType}} · {{count}} fois',
    {
      count: travel.count,
      tripType: tripTypeLabel,
    }
  )
  const actionId = `airplane-travel-edit-${id}`
  const routeId = `airplane-travel-route-${id}`
  const subtitleId = `airplane-travel-subtitle-${id}`

  return (
    <div className="relative flex flex-col gap-12 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <span className="bg-primary-200 flex size-12 shrink-0 items-center justify-center rounded-full">
          <Plane aria-hidden="true" className="text-primary-700 size-6" />
        </span>

        <div className="min-w-0">
          <p id={routeId} className="wrap-break-words mb-0 text-lg font-bold">
            <span>{route.from}</span>{' '}
            <span aria-hidden="true" className="font-normal text-slate-700">
              ⇄
            </span>{' '}
            <span className="sr-only">
              {t('airplaneTravel.route.direction', 'vers')}
            </span>{' '}
            <span>{route.to}</span>
            <span className="sr-only">,</span>
          </p>
          <p id={subtitleId} className="text-base text-slate-700">
            {subtitle}
          </p>
        </div>
      </div>

      <button
        type="button"
        data-airplane-travel-edit="true"
        aria-labelledby={`${actionId} ${routeId} ${subtitleId}`}
        onClick={onEdit}
        className="focus-visible:ring-primary-700 absolute -inset-6 z-10 cursor-pointer rounded-2xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden">
        <span id={actionId} className="sr-only">
          {t('airplaneTravel.edit', 'Modifier')}
        </span>
      </button>

      <div className="relative z-20 flex shrink-0 items-center self-end sm:self-center">
        <Button type="button" variant="link" onClick={onRemove}>
          {t('airplaneTravel.remove', 'Supprimer')}
        </Button>
      </div>
    </div>
  )
}
