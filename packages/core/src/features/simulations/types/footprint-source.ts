import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { PersonalizedAction } from '../../actions/types/action.ts'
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
  /** Markdown shown above the actions, chosen by the actions shown. Any can be empty. */
  intro: {
    /** At least one targeted action is shown */
    targeted: string
    /** Only actions that apply to everyone are shown */
    everyone: string
    /** No action is shown */
    none: string
  }
  linkedActions: FootprintSourceLinkedAction[]
}

/** An action about the source, shown when it applies to the participant */
export interface FootprintSourceLinkedAction {
  /** The action's publicodes rule `meta.id`, stored as the action's `ruleId` */
  actionRuleId: string
  /**
   * Whether the action applies only to some people, depending on their
   * situation: its rule has no hard-coded `applicable si: oui` / `non`.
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
  }[]
}
