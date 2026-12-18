'use client'

import Trans from '@/components/translation/trans/TransClient'
import Button from '@/design-system/buttons/Button'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { Plane } from 'lucide-react'
import { useId, type Ref } from 'react'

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
  const id = useId()
  const tripTypeLabel =
    travel.type === 'roundTrip'
      ? t('airplaneTravel.type.roundTrip', 'Aller-retour')
      : t('airplaneTravel.type.oneWay', 'Aller simple')
  const actionId = `airplane-travel-edit-${id}`
  const routeId = `airplane-travel-route-${id}`
  const subtitleId = `airplane-travel-subtitle-${id}`

  return (
    <div className="relative flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between md:gap-12">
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
              <Trans i18nKey="airplaneTravel.route.direction">vers</Trans>
            </span>{' '}
            <span>{route.to}</span>
            <span className="sr-only">,</span>
          </p>
          <p id={subtitleId} className="text-base text-slate-700">
            <Trans
              i18nKey="airplaneTravel.summary"
              values={{ count: travel.count, tripType: tripTypeLabel }}>
              {'{{tripType}} · {{count}} fois'}
            </Trans>
          </p>
        </div>
      </div>

      <button
        ref={editButtonRef}
        type="button"
        data-airplane-travel-edit="true"
        aria-labelledby={`${actionId} ${routeId} ${subtitleId}`}
        onClick={onEdit}
        className="focus-visible:ring-primary-700 absolute -inset-6 z-10 cursor-pointer rounded-2xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden">
        <span id={actionId} className="sr-only">
          <Trans i18nKey="airplaneTravel.edit">Modifier</Trans>
        </span>
      </button>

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
