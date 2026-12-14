import type { Group } from '@/types/groups'
import type {
  DottedName,
  Metrics,
  NodeValue,
  SuggestionValue,
} from '@incubateur-ademe/nosgestesclimat'
import type { UserSession } from '@nosgestesclimat/core/features/auth/types/user-session'
import type { SimulationStatus } from '@nosgestesclimat/core/features/simulations/validators/simulation.schema'
import type PublicodesEngine from 'publicodes'
import type {
  EvaluatedNode,
  NodeKind,
  PublicodesExpression,
  ParsedRules as PublicodesParsedRules,
  Situation as PublicodesSituation,
} from 'publicodes'

// Utils

// Could be in index.d.ts as ambiant type
export type Entries<T> = [keyof T, T[keyof T]][]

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

export interface UpdateCurrentSimulationProps {
  situation?: Situation
  /**
   * Receives the current list: a list computed during a render would drop the
   * folds added since.
   */
  getFoldedSteps?: (foldedSteps: DottedName[]) => DottedName[]
  foldedStepToAdd?: {
    foldedStep: DottedName
    value?: NodeValue
    isMosaicParent?: boolean
    isMosaicChild?: boolean
  }
  defaultAdditionalQuestionsAnswers?: Record<string, string>
  customAdditionalQuestionsAnswers?: Record<string, string>
  computedResults?: ComputedResults
  status?: SimulationStatus
}
export interface LocalStorage {
  user: User
  tutorials: Tutorials
  simulations: Simulation[]
  currentSimulationId: string
  groupToRedirectToAfterTest?: Group
}

export type Metric = Metrics

export type Situation = PublicodesSituation<DottedName>

export type ParsedRules = PublicodesParsedRules<DottedName>

export type Engine = PublicodesEngine<DottedName>

export type MissingVariables = Record<DottedName, number>

export interface FormattedSuggestion {
  label: string
  value: SuggestionValue | Record<string, SuggestionValue>
}

export type PublicodesValue = string | number | boolean

export type SafeEvaluate = <T extends PublicodesValue = PublicodesValue>(
  rule: PublicodesExpression,
  metric?: Metric
) => EvaluatedNode<NodeKind, T> | null
