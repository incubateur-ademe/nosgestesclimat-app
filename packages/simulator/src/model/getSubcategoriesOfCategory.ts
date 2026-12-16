import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

export function getSubcategoriesOfCategory(
  category: DottedName,
  subcategories: DottedName[] | undefined
): DottedName[] {
  return (
    subcategories?.filter((subcategory) => subcategory?.startsWith(category)) ??
    []
  )
}
