'use client'

import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'

import type {
  AirplaneTravelCountPeriod,
  AirplaneTravelData,
  AirplaneTravelLabels,
  AirplaneTravelMode,
  AirplaneTravelRoute,
  AirplaneTravelType,
  CompleteAirplaneTravel,
} from '../types'

export interface AirplaneTravelTypeOptionConfig {
  value: AirplaneTravelType
  label: string
}

interface UseAirplaneTravelOptions {
  travel: AirplaneTravelData
  mode: AirplaneTravelMode
  countPeriod?: AirplaneTravelCountPeriod
  onChange: (travel: AirplaneTravelData) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove?: (id: string) => void
}

export function useAirplaneTravel({
  travel,
  mode,
  countPeriod = 'year',
  onChange,
  onModeChange,
  onRemove,
}: UseAirplaneTravelOptions) {
  const { t } = useClientTranslation()
  const isThreeYearsPeriod = countPeriod === 'threeYears'

  const isComplete = isAirplaneTravelComplete(travel)
  const viewMode = getAirplaneTravelViewMode(mode, travel)
  const route = isComplete ? getAirplaneTravelRoute(travel) : null

  const airplaneTravelOptions: AirplaneTravelTypeOptionConfig[] = [
    {
      value: 'roundTrip',
      label: t('airplaneTravel.type.roundTrip', 'Aller-retour'),
    },
    {
      value: 'oneWay',
      label: t('airplaneTravel.type.oneWay', 'Aller simple'),
    },
  ]

  const labels: AirplaneTravelLabels = {
    departure: t('airplaneTravel.departure.label', 'Aéroport de départ'),
    destination: t(
      'airplaneTravel.destination.label',
      'Aéroport de destination'
    ),
    tripType: t('airplaneTravel.type.label', 'Type de voyage'),
    count: isThreeYearsPeriod
      ? t(
          'airplaneTravel.count.labelThreeYears',
          'Nombre de fois sur les 3 dernières années'
        )
      : t('airplaneTravel.count.label', 'Nombre de fois sur l’année'),
    incrementCount: isThreeYearsPeriod
      ? t(
          'airplaneTravel.count.incrementThreeYears',
          'Augmenter le nombre de fois sur les 3 dernières années'
        )
      : t(
          'airplaneTravel.count.increment',
          'Augmenter le nombre de fois sur l’année'
        ),
    decrementCount: isThreeYearsPeriod
      ? t(
          'airplaneTravel.count.decrementThreeYears',
          'Diminuer le nombre de fois sur les 3 dernières années'
        )
      : t(
          'airplaneTravel.count.decrement',
          'Diminuer le nombre de fois sur l’année'
        ),
    edit: t('airplaneTravel.edit', 'Modifier'),
    remove: t('airplaneTravel.remove', 'Supprimer'),
    direction: t('airplaneTravel.route.direction', 'vers'),
    typeOptions: airplaneTravelOptions,
  }

  const tripTypeConfig = airplaneTravelOptions.find(
    ({ value }) => value === travel.type
  )!

  const subtitle = isComplete
    ? t('airplaneTravel.summary', '{{tripType}} · {{count}} fois', {
        count: travel.count,
        tripType: tripTypeConfig.label,
      })
    : null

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

  const remove = onRemove ? () => onRemove(travel.id) : undefined

  return {
    viewMode,
    isDisplayingAllFields: isComplete,
    route,
    labels,
    subtitle,
    countInputValue: travel.count,
    countAnnouncement: t(
      'airplaneTravel.count.announcement',
      '{{count}} fois sur l’année',
      { count: travel.count }
    ),
    changeDeparture,
    changeDestination,
    changeType,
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
