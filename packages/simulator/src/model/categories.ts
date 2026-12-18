import type { Categories, DottedName } from '@incubateur-ademe/nosgestesclimat'
import { getNamespace } from './getNamespace.ts'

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

// Questions displayed in another section than their namespace.
const QUESTION_CATEGORY_OVERRIDES: Partial<Record<DottedName, TestCategory>> = {
  'logement . lieu de vie': 'profil',
}

/** Section a question belongs to, for display and per-category completion. */
export function getQuestionCategory(
  question: DottedName | null | undefined
): TestCategory | null {
  if (!question) return null
  return (
    QUESTION_CATEGORY_OVERRIDES[question] ??
    toTestCategory(getNamespace(question))
  )
}
