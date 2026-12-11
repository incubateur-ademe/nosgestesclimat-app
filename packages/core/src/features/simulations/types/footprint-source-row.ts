import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Translated } from '../../geo/types/language.ts'
import type { ImpactCo2Slug } from '../../impact-co2/data/slugs.ts'
import type {
  FootprintSourceDisplay,
  FootprintSourceEquivalentUnit,
} from './footprint-source.ts'

/** Persisted footprint source row, carrying every locale's text in a `Translated` */
export interface FootprintSourceRow {
  id: string
  ruleName: DottedName
  title: Translated
  note?: Translated
  isSameForEveryone?: boolean
  display: FootprintSourceDisplay
  /** Participants' average, in kg CO2e */
  average: number
  impact: FootprintSourceImpactRow
  solutions: FootprintSourceSolutionsRow
}

export interface FootprintSourceImpactRow {
  title: Translated
  text: Translated
  equivalence?: FootprintSourceEquivalenceRow
}

export interface FootprintSourceEquivalenceRow {
  reference: {
    impactCo2Slug: ImpactCo2Slug
    quantity: number
    label: Translated
    subLabel?: Translated
  }
  equivalents: [FootprintSourceEquivalentRow, FootprintSourceEquivalentRow]
}

export interface FootprintSourceEquivalentRow {
  impactCo2Slug: ImpactCo2Slug
  unit: Translated<FootprintSourceEquivalentUnit>
  subLabel?: Translated
}

export interface FootprintSourceSolutionsRow {
  title: Translated
  intro: {
    targeted: Translated
    everyone: Translated
    none: Translated
  }
  linkedActionRuleIds: string[]
}
