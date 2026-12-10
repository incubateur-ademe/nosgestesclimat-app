import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { ISOSupportedLanguage } from '../../geo/types/language.ts'

/**
 * `always`: listed even at 0 (a big lever that does not apply to the user).
 * `positive`: listed only when above 0.
 */
export type FootprintSourceDisplay = 'always' | 'positive'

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
}

export interface FootprintSourceSolutionsRow {
  title: string
  titleEn: string
}

/** A simulation's detailed footprint sources */
export type FootprintSources = {
  /** The `bilan` evaluation, in kg CO2e */
  total: number
  /** Largest first, values in kg CO2e */
  sources: { source: FootprintSource; value: number }[]
}
