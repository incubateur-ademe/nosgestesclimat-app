'use client'

import { useSimulator } from '@/publicodes-state'
import RavijenChart from './RavijenChart'

export default function BilanChart() {
  const { categories, subcategories } = useSimulator()

  return <RavijenChart categories={categories} subcategories={subcategories} />
}
