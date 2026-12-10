'use client'

import { cn } from 'cn'
import { createElement, useId } from 'react'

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

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'rounded-2xl border p-6',
        isMinified
          ? 'border-primary-100 bg-primary-50'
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
          onEdit={edit}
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
