'use client'

import { cn } from 'cn'
import { useId, useRef } from 'react'

import type { AirplaneTravelType } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'
import AirplaneTravelEditView from './airplaneTravel/components/AirplaneTravelEditView'
import AirplaneTravelMinifiedView from './airplaneTravel/components/AirplaneTravelMinifiedView'
import { useAirplaneTravel } from './airplaneTravel/hooks/useAirplaneTravel'
import { useAutoFocusFirstField } from './airplaneTravel/hooks/useAutoFocusFirstField'
import type { AirplaneTravelProps } from './airplaneTravel/types'

export default function AirplaneTravel({
  travel,
  mode,
  title,
  onChange,
  onModeChange,
  onRemove,
  className,
}: AirplaneTravelProps) {
  const titleId = useId()
  const sectionRef = useRef<HTMLElement>(null)

  const { viewMode, isDisplayingAllFields, route, edit, remove } =
    useAirplaneTravel({
      travel,
      mode,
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
          travel={travel}
          onEdit={edit}
          onRemove={remove}
        />
      ) : (
        <AirplaneTravelEditView
          travel={travel}
          isDisplayingAllFields={isDisplayingAllFields}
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
