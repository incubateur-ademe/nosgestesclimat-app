'use client'

import { cn } from 'cn'
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from 'framer-motion'
import { createElement, useCallback, useId, useState } from 'react'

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

const VIEW_VARIANTS: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: -6 * direction,
    transition: { duration: 0.18, ease: 'easeOut' },
  }),
  center: { opacity: 1, y: 0 },
  exit: (direction: number) => ({
    opacity: 0,
    y: 6 * direction,
    transition: { duration: 0.12, ease: 'easeOut' },
  }),
}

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
  const shouldReduceMotion = useReducedMotion() ?? false
  const direction = viewMode === 'edit' ? 1 : -1

  const [focusDepartureOnEdit, setFocusDepartureOnEdit] = useState(false)

  const handleEdit = () => {
    setFocusDepartureOnEdit(true)
    edit()
  }

  const handleFocusDepartureHandled = useCallback(() => {
    setFocusDepartureOnEdit(false)
  }, [])

  const heading = (minified: boolean) =>
    createElement(
      HEADING_TAGS[headingLevel],
      {
        id: titleId,
        className: minified
          ? 'sr-only'
          : 'mb-6 text-lg font-bold text-slate-900',
      },
      title
    )

  const view = minifiedRoute ? (
    <>
      {heading(true)}
      <AirplaneTravelMinifiedView
        route={minifiedRoute}
        subtitle={subtitle ?? ''}
        labels={labels}
        onEdit={handleEdit}
        onRemove={remove}
      />
    </>
  ) : (
    <>
      {heading(false)}
      <AirplaneTravelEditView
        travel={travel}
        mode={viewMode}
        labels={labels}
        showTripType={showTripType}
        countInputValue={countInputValue}
        canDecrement={canDecrement}
        countAnnouncement={countAnnouncement}
        focusDepartureOnMount={focusDepartureOnEdit}
        onFocusDepartureHandled={handleFocusDepartureHandled}
        onDepartureChange={changeDeparture}
        onDestinationChange={changeDestination}
        onTypeChange={changeType}
        onCountChange={changeCount}
        onCountBlur={blurCount}
        onIncrementCount={incrementCount}
        onDecrementCount={decrementCount}
      />
    </>
  )

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'relative rounded-2xl border p-6 transition-colors duration-200 motion-reduce:transition-none',
        isMinified
          ? 'border-primary-100 bg-primary-50 has-[[data-airplane-travel-edit]:hover]:border-primary-500'
          : 'border-slate-200 bg-white',
        className
      )}>
      {shouldReduceMotion ? (
        view
      ) : (
        <motion.div
          layout
          initial={false}
          transition={{ duration: 0.2, ease: 'easeOut' }}>
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={viewMode}
              custom={direction}
              variants={VIEW_VARIANTS}
              initial="enter"
              animate="center"
              exit="exit">
              {view}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  )
}
