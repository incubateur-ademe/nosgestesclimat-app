import type { AirplaneTravelData } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

export type AirplaneTravelMode = 'edit' | 'minified'

export interface AirplaneTravelRoute {
  from: string
  to: string
}

export interface AirplaneTravelProps {
  travel: AirplaneTravelData
  mode: AirplaneTravelMode
  title: string
  onChange: (travel: AirplaneTravelData) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove: (id: string) => void
  className?: string
}
