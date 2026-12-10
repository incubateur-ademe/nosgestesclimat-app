import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { PersonalizedAction } from '../../actions/types/action.ts'
import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import type { ImpactCo2Slug } from '../../impact-co2/data/slugs.ts'

/**
 * `always`: listed even at 0 (a big lever that does not apply to the user).
 * `positive`: listed only when above 0.
 */
export type FootprintSourceDisplay = 'always' | 'positive'

/**
 * A footprint source as the results page shows it, localised. The service
 * computes the rest next to it, from its {@link FootprintSourceDefinition}.
 */
export interface FootprintSource {
  id: string
  /**
   * The public model rule valuing this source, the same for every model
   * version. A simulation shows the source only when it has an evaluation of
   * this rule, which covers a model lacking it.
   *
   * Not handled yet, left for when it happens:
   * - a later model renames the rule: the source silently disappears on it;
   * - a later model keeps the name but changes what the rule adds up: the
   *   source shows a different measure, against a stale `average`.
   * - the list of footprint sources and/or their rule names causing them to disappear in older simulations
   */
  ruleName: DottedName
  title: string
  /** What the source leaves out, when its title alone could mislead */
  note?: string
  /**
   * Its emissions are split equally between all citizens: the value is
   * everyone's, independent of the user's answers.
   */
  isSameForEveryone?: boolean
  locale: ISOSupportedLanguage
  display: FootprintSourceDisplay
  /** Participants' average, in kg CO2e */
  average: number
  /** Content of the source's left column, about its impact on the climate */
  impact: FootprintSourceImpact
  /** Content of the source's right column, about what to do about it */
  solutions: FootprintSourceSolutions
}

export interface FootprintSourceImpact {
  /** « L'impact de la voiture sur le climat » */
  title: string
  /** Where the emissions come from, in markdown: a leading emoji is a list item's bullet */
  text: string
}

export interface FootprintSourceSolutions {
  /** « Des solutions pour vous », or « Comment agir » for public services */
  title: string
  /** Markdown shown above the actions, chosen by the actions shown. Any can be empty. */
  intro: {
    /** At least one targeted action is shown */
    targeted: string
    /** Only actions that apply to everyone are shown */
    everyone: string
    /** No action is shown */
    none: string
  }
}

/**
 * A localised catalogue entry: the source, plus what the service values it
 * with. Never sent to the site.
 */
export interface FootprintSourceDefinition extends FootprintSource {
  impact: FootprintSourceImpactDefinition
  solutions: FootprintSourceSolutionsDefinition
}

export interface FootprintSourceImpactDefinition extends FootprintSourceImpact {
  /** Absent when no comparison is meaningful (air conditioning, waste…) */
  equivalence?: FootprintSourceEquivalenceDefinition
}

export interface FootprintSourceSolutionsDefinition extends FootprintSourceSolutions {
  linkedActions: FootprintSourceLinkedAction[]
}

/**
 * A fixed reference amount, « 1 000 km en voiture thermique, seul », set equal
 * to two amounts of other things with the same carbon footprint. Each amount
 * is valued with Impact CO₂.
 */
export interface FootprintSourceEquivalenceDefinition {
  reference: FootprintSourceEquivalenceReferenceDefinition
  equivalents: [
    FootprintSourceEquivalentDefinition,
    FootprintSourceEquivalentDefinition,
  ]
}

export interface FootprintSourceEquivalenceReferenceDefinition {
  impactCo2Slug: ImpactCo2Slug
  /** In the slug's Impact CO₂ unit (km, meal, m² over a year…) */
  quantity: number
  /** The quantity in words, « 1 000 km » */
  label: string
  /** « en voiture thermique, seul » */
  subLabel?: string
}

export interface FootprintSourceEquivalentDefinition {
  impactCo2Slug: ImpactCo2Slug
  /** Written after the count: « 1,5 repas », « 32 allers-retours » */
  unit: FootprintSourceEquivalentUnit
  /** « en voiture électrique, seul » */
  subLabel?: string
}

/** The unit's singular and plural forms, picked with the locale's plural rules */
export interface FootprintSourceEquivalentUnit {
  one: string
  other: string
}

/** An equivalence valued with Impact CO₂: the site only formats it */
export interface FootprintSourceEquivalence {
  reference: FootprintSourceEquivalenceReference
  equivalents: [FootprintSourceEquivalent, FootprintSourceEquivalent]
}

export interface FootprintSourceEquivalenceReference {
  impactCo2Slug: ImpactCo2Slug
  /** In the slug's Impact CO₂ unit (km, meal, m² over a year…) */
  quantity: number
  /** The quantity in words, « 1 000 km » */
  label: string
  /** « en voiture thermique, seul » */
  subLabel?: string
  /** `quantity` × its Impact CO₂ value, in kg CO2e */
  footprintInKg: number
}

export interface FootprintSourceEquivalent {
  impactCo2Slug: ImpactCo2Slug
  /** Written after the count: « 1,5 repas », « 32 allers-retours » */
  unit: FootprintSourceEquivalentUnit
  /** « en voiture électrique, seul » */
  subLabel?: string
  /** How many units weigh the reference's footprint, unrounded */
  count: number
}

/** An action about the source, shown when it applies to the participant */
export interface FootprintSourceLinkedAction {
  /** The action's publicodes rule `meta.id`, stored as the action's `ruleId` */
  actionRuleId: string
  /**
   * Whether the action's applicability depends on the participant's answers
   * about this source's domain (owning a car, heating with gas…). A condition
   * on the profile alone (minor, employed, parent of pupils) does not make it
   * targeted. Kept in sync with the model by hand.
   * Display-only: it picks the intro text, never which actions are shown.
   */
  targeted: boolean
}

/** Persisted footprint source row, carrying every locale's title as its own column */
export interface FootprintSourceRow {
  id: string
  ruleName: DottedName
  title: string
  titleEn: string
  note?: string
  noteEn?: string
  isSameForEveryone?: boolean
  display: FootprintSourceDisplay
  /** Participants' average, in kg CO2e */
  average: number
  impact: FootprintSourceImpactRow
  solutions: FootprintSourceSolutionsRow
}

export interface FootprintSourceImpactRow {
  title: string
  titleEn: string
  text: string
  textEn: string
  equivalence?: FootprintSourceEquivalenceRow
}

export interface FootprintSourceEquivalenceRow {
  reference: {
    impactCo2Slug: ImpactCo2Slug
    quantity: number
    label: string
    labelEn: string
    subLabel?: string
    subLabelEn?: string
  }
  equivalents: [FootprintSourceEquivalentRow, FootprintSourceEquivalentRow]
}

export interface FootprintSourceEquivalentRow {
  impactCo2Slug: ImpactCo2Slug
  unit: FootprintSourceEquivalentUnit
  unitEn: FootprintSourceEquivalentUnit
  subLabel?: string
  subLabelEn?: string
}

export interface FootprintSourceSolutionsRow {
  title: string
  titleEn: string
  intro: {
    targeted: string
    targetedEn: string
    everyone: string
    everyoneEn: string
    none: string
    noneEn: string
  }
  linkedActions: FootprintSourceLinkedAction[]
}

/** A simulation's detailed footprint sources */
export type FootprintSources = {
  /** The `bilan` evaluation, in kg CO2e */
  total: number
  /** Largest first, values in kg CO2e */
  sources: {
    source: FootprintSource
    value: number
    /** The linked actions that apply to the participant, most impactful first */
    actions: PersonalizedAction[]
    /** The source's intro text matching the actions shown */
    introText: string
    /** `null` without a definition, or when Impact CO₂ can't value it */
    equivalence: FootprintSourceEquivalence | null
  }[]
}
