'use client'

import { cn } from 'cn'
import { useId, useRef } from 'react'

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
  shouldFocus = false,
  onFocusConsumed,
  className,
}: AirplaneTravelProps) {
  const titleId = useId()
  const sectionRef = useRef<HTMLElement>(null)

  const {
    viewMode,
    isDisplayingAllFields,
    route,
    changeDeparture,
    changeDestination,
    changeType,
    decrementCount,
    incrementCount,
    edit,
    remove,
  } = useAirplaneTravel({
    travel,
    mode,
    onChange,
    onModeChange,
    onRemove,
  })

  // Focus the first field on the edit view when the travel list requests it
  useAutoFocusFirstField({
    shouldFocus,
    sectionRef,
    onFocusConsumed,
  })

  const isMinified = viewMode === 'minified'

  return (
    <section
      ref={sectionRef}
      aria-labelledby={titleId}
      className={cn(
        'relative w-full rounded-2xl border p-4 transition-colors duration-200 motion-reduce:transition-none md:p-6',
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
          onDepartureChange={changeDeparture}
          onDestinationChange={changeDestination}
          onTypeChange={changeType}
          onDecrementCount={decrementCount}
          onIncrementCount={incrementCount}
        />
      )}
    </section>
  )
}
