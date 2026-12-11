import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import type { ActionMedia } from './action-media.ts'
import type { SeoMetadata } from './seo-metadata.ts'
import type { Theme } from './theme.ts'

/** An action one can take to improve their CO2 footprint */
export interface Action {
  id: string
  title: string
  slug: string
  trackingId: string
  language: ISOSupportedLanguage
  /**
   * Short teaser of the action (text only)
   */
  description?: string
  /**
   * Explanation of the action and its impact (Markdown)
   */
  longDescription: string
  theme: Pick<Theme, 'id' | 'key' | 'slug' | 'trackingId' | 'title' | 'emoji'>
  /** Publicodes rule. Using an id is more stable than the rule name */
  ruleId: string
  /**
   * Id of the action's rule: its public rule's default-metric Rule row. Null
   * until the action's Notion row names its rule.
   */
  ruleIdV2: number | null
  /**
   * Whether the action's applicability varies between people, meaning its
   * rule has no hard-coded `applicable si: oui` / `non`.
   */
  targeted?: boolean
  /** Visual content that illustrates the action such as ImpactCO2 widgets */
  media?: ActionMedia
  /**
   * Suggestions on how to implement the action in practice (Markdown)
   */
  tips?: string
  /**
   * Financial benefits, aid or subsidies in order to implement the action (Markdown)
   */
  financialIncentives?: string
  /** Additional resources (Markdown) */
  furtherExplore?: string
  /** Metadata for SEO */
  metadata: SeoMetadata
  publishedAt: Date | null
  deletedAt: Date | null
}

/** Translatable content for a single non-canonical locale */
export interface ActionTranslationInput {
  title: string
  slug: string
  description?: string | null
  longDescription: string
  media?: ActionMedia | null
  tips?: string | null
  financialIncentives?: string | null
  furtherExplore?: string | null
  metadata?: SeoMetadata | null
}

export interface NewAction {
  trackingId: string
  ruleId: string
  /** Id of the action's rule: its public rule's default-metric Rule row. */
  ruleIdV2: number | null
  themeId: string
  targeted?: boolean | null
  publishedAt?: Date | null
  deletedAt?: Date | null
  /**
   * Translations for the action. French ('fr') is always required.
   * - non nullish value is upserted
   * - absent / `undefined` translation keeps the existing untouched
   * - `null` deletes the translation
   */
  translations: Partial<
    Record<ISOSupportedLanguage, ActionTranslationInput | null>
  > & {
    fr: ActionTranslationInput
  }
}

export type UpdatedAction = Partial<NewAction>

export interface NewActionChoice {
  userId: string
  actionId: string
  // @TODO: update when product has decided possible choices
  type: ActionChoiceType
}

export type ActionChoice = {
  id: string
  chosenAt: Date
  userId: string
  actionId: string
  // @TODO: update when product has decided possible choices
  type: ActionChoiceType
}

// Currently only supports committed or not commited (null).
// Rejected may be implemented later if we want to allow users to explicitely
// state that they won't commit to a given action.
export type ActionChoiceType = 'committed' // | 'rejected'

export type ActionEvaluation =
  // Case 1. The action is applicable and the impact is either a number or not evaluable
  | {
      applicable: true
      impact: number | undefined
    }
  // Case 2. The action is not applicable
  | {
      applicable: false
      impact: undefined
    }
  // Case 3. Missing data to assess the action
  | {
      applicable: undefined
      impact: undefined
    }

export type NewActionAssessment = {
  simulationId: string
  actionId: string
} & ActionEvaluation

/** An action assessment as stored, read back by the code that writes them. */
export type StoredActionAssessment = NewActionAssessment & {
  id: string
  createdAt: Date
}

/** What a simulation says about an action, as personalized actions carry it */
export type ActionAssessment =
  // Case 1. The action is applicable, with an impact or with none
  | {
      applicable: true
      impact: number | undefined
    }
  // Case 2. The action is not applicable
  | {
      applicable: false
      impact: undefined
    }
  // Case 3. Missing data to assess the action
  | {
      applicable: undefined
      impact: undefined
    }

export interface PersonalizedAction extends Action {
  choice: Pick<ActionChoice, 'type' | 'chosenAt'> | null
  assessment: ActionAssessment | null
}

/** An action optionally enriched with user-specific data, when available */
export type MaybePersonalizedAction =
  | (Action & {
      assessment?: null
      choice?: null
    })
  | PersonalizedAction

export interface ActionPlan {
  numberOfCommittedActions: number
  totalImpact: number
}
