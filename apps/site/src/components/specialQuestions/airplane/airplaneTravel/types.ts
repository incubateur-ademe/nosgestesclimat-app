import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

export type AirplaneTravelMode = 'edit' | 'minified'

export interface AirplaneTravelRoute {
  from: string
  to: string
}

export interface AirplaneTravelProps {
  travel: AirplaneTravel
  mode: AirplaneTravelMode
  title: string
  onChange: (travel: AirplaneTravel) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove?: (id: string) => void
  shouldFocus?: boolean
  onFocusConsumed?: () => void
  className?: string
}
