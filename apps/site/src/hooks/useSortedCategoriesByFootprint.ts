import { useEngine } from '@/publicodes-state'
import { useMemo } from 'react'

export function useSortedCategoriesByFootprint() {
  const simulator = useEngine()
  const categories = simulator?.categories ?? []

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => simulator?.getNumericValue(category))
  }, [categories, simulator])

  const sortedCategories = useMemo(() => {
    return filteredCategories.sort((categoryA, categoryB) => {
      const valueA = simulator?.getNumericValue(categoryA) ?? 0
      const valueB = simulator?.getNumericValue(categoryB) ?? 0

      return valueB - valueA
    })
  }, [filteredCategories, simulator])

  return {
    sortedCategories,
  }
}
