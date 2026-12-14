import type { Categories } from '@incubateur-ademe/nosgestesclimat'

export type TestCategory = Exclude<Categories, 'services sociétaux'> | 'profil'

export const orderedTestCategories: Exclude<
  Categories,
  'services sociétaux'
>[] = ['logement', 'alimentation', 'transport', 'divers']

export const orderedTestCategoriesWithProfile: TestCategory[] = [
  ...orderedTestCategories,
  'profil',
]

export const orderedCategories: Categories[] = [
  ...orderedTestCategories,
  'services sociétaux',
]

const testCategoriesSet: ReadonlySet<string> = new Set(
  orderedTestCategoriesWithProfile
)

export function toTestCategory(
  value: string | null | undefined
): TestCategory | null {
  return value && testCategoriesSet.has(value) ? (value as TestCategory) : null
}
