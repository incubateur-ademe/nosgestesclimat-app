import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type {
  FootprintSource,
  FootprintSourceEquivalenceItem,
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
  /** The rule names of the actions about the source, shown when they apply to the participant */
  linkedActionRuleNames: DottedName[]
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

export interface FootprintSourceEquivalenceReferenceDefinition extends FootprintSourceEquivalentDefinition {
  /** In the slug's Impact CO₂ unit (km, meal, m² over a year…) */
  quantity: number
  /**
   * Written before the unit when it has its own scale: 1 « café par jour » for
   * 365 coffees. `quantity` is written otherwise.
   */
  quantityDisplay?: number
}

export type FootprintSourceEquivalentDefinition = FootprintSourceEquivalenceItem
