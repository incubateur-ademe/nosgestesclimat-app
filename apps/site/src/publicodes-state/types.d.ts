import type { Group } from '@/types/groups'
import type {
  DottedName,
  SuggestionValue,
} from '@incubateur-ademe/nosgestesclimat'
import type { UserSession } from '@nosgestesclimat/core/features/auth/types/user-session'
import type { Metric } from '@nosgestesclimat/simulator'

export type {
  Metric,
  MissingVariables,
  PublicodesValue,
  Situation,
} from '@nosgestesclimat/simulator'

export type Entries<T> = {
  [K in keyof T]-?: [K, T[K]]
}[keyof T][]

// User and simulation types

export interface UserOrganisationInfo {
  administratorEmail?: string
  slug?: string
  name?: string
}

export interface RegionFromGeolocation {
  code: string
  name: string
}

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

export interface LocalStorage {
  user: User
  tutorials: Tutorials
  simulations: Simulation[]
  currentSimulationId: string
  groupToRedirectToAfterTest?: Group
}

export interface FormattedSuggestion {
  label: string
  value: SuggestionValue | Record<string, SuggestionValue>
}
