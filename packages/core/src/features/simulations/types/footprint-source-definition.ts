import type { ImpactCo2Slug } from '../../impact-co2/data/slugs.ts'
import type {
  FootprintSource,
  FootprintSourceEquivalentUnit,
  FootprintSourceImpact,
  FootprintSourceSolutions,
} from './footprint-source.ts'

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
  /** The `ruleId` of the actions about the source, shown when they apply to the participant */
  linkedActionRuleIds: string[]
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
