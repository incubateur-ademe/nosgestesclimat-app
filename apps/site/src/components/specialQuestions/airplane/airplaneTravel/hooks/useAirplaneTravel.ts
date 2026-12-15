'use client'

import type { Airport } from '@/design-system/inputs/AirportComboBox'
import { useClientTranslation } from '@/hooks/useClientTranslation'

import type {
  AirplaneTravelData,
  AirplaneTravelLabels,
  AirplaneTravelMode,
  AirplaneTravelRoute,
  AirplaneTravelType,
  CompleteAirplaneTravel,
} from '../types'
import { useAirplaneTravelCount } from './useAirplaneTravelCount'

export interface AirplaneTravelTypeOptionConfig {
  value: AirplaneTravelType
  labelKey: string
  fallbackLabel: string
  summaryLabelKey: string
  summaryFallbackLabel: string
}

export const AIRPLANE_TRAVEL_TYPE_OPTIONS: Record<
  AirplaneTravelType,
  AirplaneTravelTypeOptionConfig
> = {
  roundTrip: {
    value: 'roundTrip',
    labelKey: 'airplaneTravel.type.roundTrip',
    fallbackLabel: 'Aller retour',
    summaryLabelKey: 'airplaneTravel.type.roundTripSummary',
    summaryFallbackLabel: 'Aller-retour',
  },
  oneWay: {
    value: 'oneWay',
    labelKey: 'airplaneTravel.type.oneWay',
    fallbackLabel: 'Aller simple',
    summaryLabelKey: 'airplaneTravel.type.oneWaySummary',
    summaryFallbackLabel: 'Aller simple',
  },
}

interface UseAirplaneTravelOptions {
  travel: AirplaneTravelData
  mode: AirplaneTravelMode
  onChange: (travel: AirplaneTravelData) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove: (id: string) => void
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
    typeOptions: Object.values(AIRPLANE_TRAVEL_TYPE_OPTIONS).map((option) => ({
      value: option.value,
      label: t(option.labelKey, option.fallbackLabel),
    })),
  }

  const tripTypeConfig = AIRPLANE_TRAVEL_TYPE_OPTIONS[travel.type]

  const subtitle = isComplete
    ? t('airplaneTravel.summary', '{{tripType}} · {{count}} fois', {
        count: travel.count,
        tripType: t(
          tripTypeConfig.summaryLabelKey,
          tripTypeConfig.summaryFallbackLabel
        ),
      })
    : null

  const countAnnouncement =
    count.announcedCount === null
      ? ''
      : t('airplaneTravel.count.announcement', '{{count}} fois sur l’année', {
          count: count.announcedCount,
        })

  const changeDeparture = (departure: Airport) => {
    onChange({ ...travel, departure })
  }

  const changeDestination = (destination: Airport) => {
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

export const getAirportDisplayName = (airport: Airport): string =>
  airport.airport.replace(/\s+Airport$/i, '')

export const isAirplaneTravelComplete = (
  travel: AirplaneTravelData
): travel is CompleteAirplaneTravel =>
  travel.departure !== null && travel.destination !== null

export const getAirplaneTravelViewMode = (
  mode: AirplaneTravelMode,
  travel: AirplaneTravelData
): AirplaneTravelMode =>
  mode === 'minified' && isAirplaneTravelComplete(travel) ? 'minified' : 'edit'

export const getAirplaneTravelRoute = (
  travel: CompleteAirplaneTravel
): AirplaneTravelRoute => ({
  from: getAirportDisplayName(travel.departure),
  to: getAirportDisplayName(travel.destination),
})
