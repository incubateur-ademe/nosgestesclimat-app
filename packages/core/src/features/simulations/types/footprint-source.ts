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
  /** Human readable id for tracking purposes, in snake case */
  trackingId: string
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
    /** At least one targeted action (see `Action.targeted`) is shown */
    targeted: string
    /** Only actions that apply to everyone are shown */
    everyone: string
    /** No action is shown */
    none: string
  }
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

/** What an amount of an equivalence counts, in which unit */
export interface FootprintSourceEquivalenceItem {
  impactCo2Slug: ImpactCo2Slug
  /** Written after the number: « 1 000 km », « 1,5 repas », « 32 allers-retours » */
  unit: FootprintSourceEquivalentUnit
  /** « en voiture thermique, seul » */
  subLabel?: string
}

export interface FootprintSourceEquivalent extends FootprintSourceEquivalenceItem {
  /**
   * In the slug's Impact CO₂ unit (km, meal, m² over a year…). For an
   * equivalent, how many weigh the reference's footprint, unrounded.
   */
  quantity: number
}

export interface FootprintSourceEquivalenceReference extends FootprintSourceEquivalent {
  /**
   * Written before the unit when it has its own scale: 1 « café par jour » for
   * 365 coffees. `quantity` is written otherwise.
   */
  quantityDisplay?: number
  /** `quantity` × its Impact CO₂ value, in kg CO2e */
  footprintInKg: number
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
