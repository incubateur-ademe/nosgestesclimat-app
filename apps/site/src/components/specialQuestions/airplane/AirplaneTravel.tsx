'use client'

import { cn } from 'cn'
import { useId, useRef } from 'react'

import type { Airport } from '@/design-system/inputs/AirportComboBox'
import AirplaneTravelEditView from './airplaneTravel/components/AirplaneTravelEditView'
import AirplaneTravelMinifiedView from './airplaneTravel/components/AirplaneTravelMinifiedView'
import { useAirplaneTravel } from './airplaneTravel/hooks/useAirplaneTravel'
import { useAutoFocusFirstField } from './airplaneTravel/hooks/useAutoFocusFirstField'
import type {
  AirplaneTravelProps,
  AirplaneTravelType,
} from './airplaneTravel/types'

export default function AirplaneTravel({
  travel,
  mode,
  title,
  countPeriod = 'year',
  onChange,
  onModeChange,
  onRemove,
  className,
}: AirplaneTravelProps) {
  const titleId = useId()
  const sectionRef = useRef<HTMLElement>(null)

  const {
    viewMode,
    isDisplayingAllFields,
    route,
    labels,
    subtitle,
    countAnnouncement,
    edit,
    remove,
  } = useAirplaneTravel({
    travel,
    mode,
    countPeriod,
    onChange,
    onModeChange,
    onRemove,
  })

  // Focus the first field on the edit view when switching from minified
  // to edit mode
  useAutoFocusFirstField({
    viewMode,
    sectionRef,
  })

  const isMinified = viewMode === 'minified'

  return (
    <section
      ref={sectionRef}
      aria-labelledby={titleId}
      className={cn(
        'relative w-full rounded-2xl border p-6 transition-colors duration-200 motion-reduce:transition-none',
        isMinified
          ? 'border-primary-100 bg-primary-50 has-[[data-airplane-travel-edit]:hover]:border-primary-500'
          : 'border-slate-200 bg-white',
        className
      )}>
      <h3
        id={titleId}
        className={
          isMinified ? 'sr-only' : 'mb-6 text-lg font-bold text-slate-900'
        }>
        {title}
      </h3>

      {isMinified ? (
        <AirplaneTravelMinifiedView
          route={route!}
          subtitle={subtitle ?? ''}
          labels={labels}
          onEdit={edit}
          onRemove={remove}
        />
      ) : (
        <AirplaneTravelEditView
          travel={travel}
          labels={labels}
          isDisplayingAllFields={isDisplayingAllFields}
          countAnnouncement={countAnnouncement}
          onDepartureChange={(departure: Airport) =>
            onChange({ ...travel, departure })
          }
          onDestinationChange={(destination: Airport) =>
            onChange({ ...travel, destination })
          }
          onTypeChange={(type: AirplaneTravelType) =>
            onChange({ ...travel, type })
          }
          onDecrementCount={() =>
            onChange({ ...travel, count: travel.count - 1 })
          }
          onIncrementCount={() =>
            onChange({ ...travel, count: travel.count + 1 })
          }
        />
      )}
    </section>
  )
}
