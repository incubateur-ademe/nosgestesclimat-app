'use client'

import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'
import { useClientTranslation } from '@/hooks/useClientTranslation'

import {
  AIRPLANE_TRAVEL_TYPE_OPTIONS,
  getAirplaneTravelRoute,
  getAirplaneTravelViewMode,
  getTripTypeLabelKey,
  isAirplaneTravelComplete,
} from '../helpers/airplaneTravelHelpers'
import type {
  AirplaneTravelData,
  AirplaneTravelLabels,
  AirplaneTravelMode,
  AirplaneTravelType,
} from '../types'
import { useAirplaneTravelCount } from './useAirplaneTravelCount'

interface UseAirplaneTravelOptions {
  travel: AirplaneTravelData
  mode: AirplaneTravelMode
  onChange: (travel: AirplaneTravelData) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove: (id: string) => void
}

const TRIP_TYPE_FALLBACK_LABELS: Record<AirplaneTravelType, string> = {
  roundTrip: 'Aller-retour',
  oneWay: 'Aller simple',
}

export function useAirplaneTravel({
  travel,
  mode,
  onChange,
  onModeChange,
  onRemove,
}: UseAirplaneTravelOptions) {
  const { t } = useClientTranslation()

  const isComplete = isAirplaneTravelComplete(travel)
  const viewMode = getAirplaneTravelViewMode(mode, travel)
  const route = isComplete ? getAirplaneTravelRoute(travel) : null

  const count = useAirplaneTravelCount({
    count: travel.count,
    onChange: (nextCount) => onChange({ ...travel, count: nextCount }),
  })

  const labels: AirplaneTravelLabels = {
    departure: t('airplaneTravel.departure.label', 'Aéroport de départ'),
    destination: t(
      'airplaneTravel.destination.label',
      'Aéroport de destination'
    ),
    tripType: t('airplaneTravel.type.label', 'Type de voyage'),
    count: t('airplaneTravel.count.label', 'Nombre de fois sur l’année'),
    incrementCount: t(
      'airplaneTravel.count.increment',
      'Augmenter le nombre de fois sur l’année'
    ),
    decrementCount: t(
      'airplaneTravel.count.decrement',
      'Diminuer le nombre de fois sur l’année'
    ),
    edit: t('airplaneTravel.edit', 'Modifier'),
    remove: t('airplaneTravel.remove', 'Supprimer'),
    direction: t('airplaneTravel.route.direction', 'vers'),
    typeOptions: AIRPLANE_TRAVEL_TYPE_OPTIONS.map((option) => ({
      value: option.value,
      label: t(option.labelKey, option.fallbackLabel),
    })),
  }

  const tripTypeLabel = t(
    getTripTypeLabelKey(travel.type),
    TRIP_TYPE_FALLBACK_LABELS[travel.type]
  )

  const subtitle = isComplete
    ? t('airplaneTravel.summary', '{{tripType}} · {{count}} fois', {
        count: travel.count,
        tripType: tripTypeLabel,
      })
    : null

  const countAnnouncement =
    count.announcedCount === null
      ? ''
      : t('airplaneTravel.count.announcement', '{{count}} fois sur l’année', {
          count: count.announcedCount,
        })

  const changeDeparture = (departure: AirportOption) => {
    onChange({ ...travel, departure })
  }

  const changeDestination = (destination: AirportOption) => {
    onChange({ ...travel, destination })
  }

  const changeType = (type: AirplaneTravelType) => {
    onChange({ ...travel, type })
  }

  const edit = () => {
    onModeChange('edit')
  }

  const remove = () => {
    onRemove(travel.id)
  }

  return {
    viewMode,
    showTripType: isComplete,
    route,
    labels,
    tripTypeLabel,
    subtitle,
    countInputValue: count.inputValue,
    canDecrement: count.canDecrement,
    countAnnouncement,
    changeDeparture,
    changeDestination,
    changeType,
    changeCount: count.handleChange,
    blurCount: count.handleBlur,
    incrementCount: count.increment,
    decrementCount: count.decrement,
    edit,
    remove,
  }
}
