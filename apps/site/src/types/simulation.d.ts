import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { UserSession } from '@nosgestesclimat/core/features/auth/types/user-session'
import type { Metric } from '@nosgestesclimat/simulator'

export type { Metric, Situation } from '@nosgestesclimat/simulator'

export type Entries<T> = {
  [K in keyof T]-?: [K, T[K]]
}[keyof T][]

export type User = UserSession & {
  name?: string
}

export type Tutorials = Record<string, boolean>

export interface ComputedResultsSubcategories {
  transport: Record<DottedName, number>
  logement: Record<DottedName, number>
  alimentation: Record<DottedName, number>
  divers: Record<DottedName, number>
  'services sociétaux': Record<DottedName, number>
}

export interface ComputedResultsFootprint {
  bilan: number
  categories: Record<DottedName, number>
  subcategories: Record<DottedName, number>
}

export type ComputedResults = Record<Metric, ComputedResultsFootprint>
