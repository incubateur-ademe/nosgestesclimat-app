'use client'

import Button from '@/design-system/buttons/Button'
import AirportComboBox from '@/design-system/inputs/AirportComboBox'
import { cn } from 'cn'
import { Minus, Plus } from 'lucide-react'
import { useId } from 'react'

import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'

import { MIN_AIRPLANE_TRAVEL_COUNT } from '../constants'
import type {
  AirplaneTravelData,
  AirplaneTravelLabels,
  AirplaneTravelType,
} from '../types'

interface AirplaneTravelEditViewProps {
  travel: AirplaneTravelData
  labels: AirplaneTravelLabels
  isDisplayingAllFields: boolean
  countAnnouncement: string
  onDepartureChange: (airport: Airport) => void
  onDestinationChange: (airport: Airport) => void
  onTypeChange: (type: AirplaneTravelType) => void
  onDecrementCount: () => void
  onIncrementCount: () => void
}

export default function AirplaneTravelEditView({
  travel,
  labels,
  isDisplayingAllFields,
  countAnnouncement,
  onDepartureChange,
  onDestinationChange,
  onTypeChange,
  onDecrementCount,
  onIncrementCount,
}: AirplaneTravelEditViewProps) {
  const id = useId()
  const countInputId = `airplane-travel-count-${id}`
  const typeInputName = `airplane-travel-type-${id}`

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <AirportComboBox
          key={`${travel.id}-departure`}
          name={`${travel.id}-departure`}
          label={labels.departure}
          defaultValue={travel.departure}
          onChange={onDepartureChange}
          required
        />
        <AirportComboBox
          key={`${travel.id}-destination`}
          name={`${travel.id}-destination`}
          label={labels.destination}
          defaultValue={travel.destination}
          onChange={onDestinationChange}
          required
        />
      </div>

      {isDisplayingAllFields ? (
        <div className="grid gap-6 sm:grid-cols-2">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 w-full text-left text-base font-bold text-slate-900">
              {labels.tripType}
            </legend>

            <div className="flex flex-wrap gap-2">
              {labels.typeOptions.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    'group inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-500 bg-white px-4 py-3 text-base text-slate-900 transition-colors',
                    'hover:bg-primary-50',
                    'group-has-checked:border-primary-700 group-has-checked:bg-primary-50',
                    'focus-within:ring-primary-700 focus-within:ring-2 focus-within:ring-offset-2'
                  )}>
                  <input
                    type="radio"
                    name={typeInputName}
                    value={option.value}
                    checked={travel.type === option.value}
                    onChange={() => onTypeChange(option.value)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="group-has-checked:border-primary-700 relative flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-500 bg-white">
                    <span className="group-has-checked:bg-primary-700 absolute size-2.5 rounded-full bg-transparent" />
                  </span>
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2">
            <label
              htmlFor={countInputId}
              className="text-base font-bold text-slate-900">
              {labels.count}
            </label>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                className="size-11 shrink-0 rounded-full p-0"
                aria-label={labels.decrementCount}
                disabled={travel.count === MIN_AIRPLANE_TRAVEL_COUNT}
                onClick={onDecrementCount}>
                <Minus aria-hidden="true" className="size-4" />
              </Button>

              <input
                id={countInputId}
                name={`${travel.id}-count`}
                value={travel.count}
                type="number"
                inputMode="numeric"
                min={MIN_AIRPLANE_TRAVEL_COUNT}
                step={1}
                autoComplete="off"
                className="focus-visible:ring-primary-700 h-11 w-16 rounded-md border border-slate-500 bg-white text-center text-base focus-visible:ring-2 focus-visible:ring-offset-3 focus-visible:outline-hidden"
              />

              <Button
                type="button"
                size="sm"
                className="size-11 shrink-0 rounded-full p-0"
                aria-label={labels.incrementCount}
                onClick={onIncrementCount}>
                <Plus aria-hidden="true" className="size-4" />
              </Button>
            </div>

            <span role="status" aria-live="polite" className="sr-only">
              {countAnnouncement}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
