'use client'

import Button from '@/design-system/buttons/Button'
import { Plane } from 'lucide-react'

import type { AirplaneTravelLabels, AirplaneTravelRoute } from '../types'

interface AirplaneTravelMinifiedViewProps {
  route: AirplaneTravelRoute
  subtitle: string
  labels: Pick<AirplaneTravelLabels, 'edit' | 'remove' | 'direction'>
  onEdit: () => void
  onRemove: () => void
}

export default function AirplaneTravelMinifiedView({
  route,
  subtitle,
  labels,
  onEdit,
  onRemove,
}: AirplaneTravelMinifiedViewProps) {
  return (
    <div className="flex flex-col gap-12 sm:flex-row sm:items-center sm:justify-between">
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
            <span className="sr-only">{labels.direction} </span>
            <span>{route.to}</span>
          </p>
          <p className="text-base text-slate-700">{subtitle}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end md:self-center">
        <Button type="button" variant="link" onClick={onEdit}>
          {labels.edit}
        </Button>
        <Button type="button" variant="link" onClick={onRemove}>
          {labels.remove}
        </Button>
      </div>
    </div>
  )
}
