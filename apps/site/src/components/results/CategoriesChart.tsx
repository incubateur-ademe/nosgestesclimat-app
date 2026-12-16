'use client'

import VerticalBarChart from '@/components/charts/VerticalBarChart'
import { useIsClient } from '@/hooks/useIsClient'
import { useSortedCategoriesByFootprint } from '@/hooks/useSortedCategoriesByFootprint'
import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import { cn } from 'cn'
import CategoryChartItem from './categoriesChart/CategoryChartItem'

interface Props {
  className?: string
}
export default function CategoriesChart({ className }: Props) {
  // The engine only exists on the client (see `useSimulator`): rendered during
  // hydration, the chart would show its categories where the server rendered an
  // empty list, and React would regenerate the whole tree. Waiting for the
  // mount keeps both renders identical.
  const isClient = useIsClient()

  if (!isClient) {
    return null
  }

  return <CategoriesChartContent className={className} />
}

function CategoriesChartContent({ className }: Props) {
  const { sortedCategories } = useSortedCategoriesByFootprint()
  const { getNumericValue } = useSimulator()
  const firstCategoryValue = getNumericValue(sortedCategories[0] ?? 'logement')

  return (
    <VerticalBarChart className={cn('md:hidden', className)}>
      {sortedCategories.map((category, index) => (
        <CategoryChartItem
          key={category}
          category={category}
          maxValue={firstCategoryValue}
          index={index}
        />
      ))}
    </VerticalBarChart>
  )
}
