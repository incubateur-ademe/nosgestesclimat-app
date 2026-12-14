'use client'

import { cn } from 'cn'
import { createElement, useEffect, useId, useRef } from 'react'

import AirplaneTravelEditView from './airplaneTravel/components/AirplaneTravelEditView'
import AirplaneTravelMinifiedView from './airplaneTravel/components/AirplaneTravelMinifiedView'
import { useAirplaneTravel } from './airplaneTravel/hooks/useAirplaneTravel'
import type { AirplaneTravelProps } from './airplaneTravel/types'

const HEADING_TAGS = {
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
  6: 'h6',
} as const

export default function AirplaneTravel({
  travel,
  mode,
  title,
  headingLevel = 3,
  onChange,
  onModeChange,
  onRemove,
  className,
}: AirplaneTravelProps) {
  const titleId = useId()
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

  const sectionRef = useRef<HTMLElement>(null)
  const shouldFocusDepartureRef = useRef(false)

  useEffect(() => {
    if (!shouldFocusDepartureRef.current || viewMode !== 'edit') return

    shouldFocusDepartureRef.current = false
    sectionRef.current
      ?.querySelector<HTMLInputElement>('input[role="combobox"]')
      ?.focus()
  }, [viewMode])

  const handleEdit = () => {
    shouldFocusDepartureRef.current = true
    edit()
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby={titleId}
      className={cn(
        'relative rounded-2xl border p-6',
        isMinified
          ? 'border-primary-100 bg-primary-50 has-[[data-airplane-travel-edit]:hover]:border-primary-500 transition-colors'
          : 'border-slate-200 bg-white',
        className
      )}>
      {createElement(
        HEADING_TAGS[headingLevel],
        {
          id: titleId,
          className: isMinified
            ? 'sr-only'
            : 'mb-6 text-lg font-bold text-slate-900',
        },
        title
      )}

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
          mode={viewMode}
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
