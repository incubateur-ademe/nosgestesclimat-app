import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import { useMemo } from 'react'

export function useSortedCategoriesByFootprint() {
  const { categories, getNumericValue } = useSimulator()

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => getNumericValue(category))
  }, [categories, getNumericValue])

  const sortedCategories = useMemo(() => {
    return filteredCategories.sort((categoryA, categoryB) => {
      const valueA = getNumericValue(categoryA)
      const valueB = getNumericValue(categoryB)

      return valueB - valueA
    })
  }, [filteredCategories, getNumericValue])

  return {
    sortedCategories,
  }
}
