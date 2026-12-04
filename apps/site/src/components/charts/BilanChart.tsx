'use client'

import { useEngine } from '@/publicodes-state'
import RavijenChart from './RavijenChart'

export default function BilanChart() {
  const simulator = useEngine()

  return (
    <RavijenChart
      categories={simulator?.categories ?? []}
      subcategories={simulator?.subcategories}
    />
  )
}
