'use client'

import { cn } from 'cn'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

import AirplaneTravelEditView from './airplaneTravel/components/AirplaneTravelEditView'
import AirplaneTravelMinifiedView from './airplaneTravel/components/AirplaneTravelMinifiedView'
import { useAirplaneTravel } from './airplaneTravel/hooks/useAirplaneTravel'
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
  const [focusDepartureOnEdit, setFocusDepartureOnEdit] = useState(false)

  const {
    viewMode,
    showTripType,
    route,
    labels,
    subtitle,
    countInputValue,
    canDecrement,
    countAnnouncement,
    changeDeparture,
    changeDestination,
    changeType,
    changeCount,
    blurCount,
    incrementCount,
    decrementCount,
    edit,
    remove,
  } = useAirplaneTravel({
    travel,
    mode,
    onChange,
    onModeChange,
    onRemove,
  })

  const minifiedRoute = viewMode === 'minified' ? route : null
  const isMinified = minifiedRoute !== null

  useEffect(() => {
    if (viewMode !== 'edit' || !focusDepartureOnEdit) return

    sectionRef.current
      ?.querySelector<HTMLInputElement>('input[role="combobox"]')
      ?.focus()
    setFocusDepartureOnEdit(false)
  }, [focusDepartureOnEdit, viewMode])

  const handleEdit = useCallback(() => {
    setFocusDepartureOnEdit(true)
    edit()
  }, [edit])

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

      {minifiedRoute ? (
        <AirplaneTravelMinifiedView
          route={minifiedRoute}
          subtitle={subtitle ?? ''}
          labels={labels}
          onEdit={handleEdit}
          onRemove={remove}
        />
      ) : (
        <AirplaneTravelEditView
          travel={travel}
          labels={labels}
          showTripType={showTripType}
          countInputValue={countInputValue}
          canDecrement={canDecrement}
          countAnnouncement={countAnnouncement}
          onDepartureChange={changeDeparture}
          onDestinationChange={changeDestination}
          onTypeChange={changeType}
          onCountChange={changeCount}
          onCountBlur={blurCount}
          onIncrementCount={incrementCount}
          onDecrementCount={decrementCount}
        />
      )}
    </section>
  )
}
