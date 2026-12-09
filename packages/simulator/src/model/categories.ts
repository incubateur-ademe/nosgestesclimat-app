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
