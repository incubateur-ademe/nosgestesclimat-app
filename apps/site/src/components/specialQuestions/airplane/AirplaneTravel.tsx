'use client'

import { cn } from 'cn'
import { useId } from 'react'

import AirplaneTravelEditView from './airplaneTravel/components/AirplaneTravelEditView'
import AirplaneTravelMinifiedView from './airplaneTravel/components/AirplaneTravelMinifiedView'
import { useAirplaneTravel } from './airplaneTravel/hooks/useAirplaneTravel'
import { useAirplaneTravelFocus } from './airplaneTravel/hooks/useAirplaneTravelFocus'
import type { AirplaneTravelProps } from './airplaneTravel/types'

export default function AirplaneTravel({
  travel,
  mode,
  title,
  onChange,
  onModeChange,
  onRemove,
  focusRequest,
  className,
}: AirplaneTravelProps) {
  const titleId = useId()
  const { firstFieldRef, editButtonRef } = useAirplaneTravelFocus({
    focusRequest,
  })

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

  const isMinified = viewMode === 'minified'

  return (
    <section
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
          editButtonRef={editButtonRef}
          onEdit={edit}
          onRemove={remove}
        />
      ) : (
        <AirplaneTravelEditView
          travel={travel}
          isDisplayingAllFields={isDisplayingAllFields}
          departureInputRef={firstFieldRef}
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
