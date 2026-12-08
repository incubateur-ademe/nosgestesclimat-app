import { useSimulator } from '@/publicodes-state'
import { useMemo } from 'react'

export function useSortedCategoriesByFootprint() {
  const { categories, value } = useSimulator()

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => value(category))
  }, [categories, value])

  const sortedCategories = useMemo(() => {
    return filteredCategories.sort((categoryA, categoryB) => {
      const valueA = value(categoryA)
      const valueB = value(categoryB)

      return valueB - valueA
    })
  }, [filteredCategories, value])

  return {
    sortedCategories,
  }
}
