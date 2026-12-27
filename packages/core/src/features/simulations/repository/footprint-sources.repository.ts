import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import { footprintSources } from '../data/footprint-sources/index.ts'
import type {
  FootprintSourceDefinition,
  FootprintSourceEquivalenceDefinition,
  FootprintSourceEquivalentDefinition,
  FootprintSourceImpactDefinition,
  FootprintSourceSolutionsDefinition,
} from '../types/footprint-source-definition.ts'
import type {
  FootprintSourceEquivalenceRow,
  FootprintSourceEquivalentRow,
  FootprintSourceImpactRow,
  FootprintSourceSolutionsRow,
} from '../types/footprint-source-row.ts'

// kept async so the catalogue can move to the database without changing callers
export const findFootprintSources = async (
  locale: ISOSupportedLanguage = 'fr'
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<FootprintSourceDefinition[]> => {
  return footprintSources.map(
    ({ title, note, impact, solutions, ...source }) => ({
      ...source,
      title: title[locale],
      note: note?.[locale],
      impact: localiseImpact(impact, locale),
      solutions: localiseSolutions(solutions, locale),
      locale,
    })
  )
}

const localiseImpact = (
  { title, text, equivalence }: FootprintSourceImpactRow,
  locale: ISOSupportedLanguage
): FootprintSourceImpactDefinition => ({
  title: title[locale],
  text: text[locale],
  ...(equivalence && {
    equivalence: localiseEquivalence(equivalence, locale),
  }),
})

const localiseEquivalence = (
  {
    reference: { quantity, quantityDisplay, ...reference },
    equivalents: [first, second],
  }: FootprintSourceEquivalenceRow,
  locale: ISOSupportedLanguage
): FootprintSourceEquivalenceDefinition => ({
  reference: {
    ...localiseEquivalent(reference, locale),
    quantity,
    quantityDisplay,
  },
  equivalents: [
    localiseEquivalent(first, locale),
    localiseEquivalent(second, locale),
  ],
})

const localiseEquivalent = (
  { unit, subLabel, ...equivalent }: FootprintSourceEquivalentRow,
  locale: ISOSupportedLanguage
): FootprintSourceEquivalentDefinition => ({
  ...equivalent,
  unit: unit[locale],
  subLabel: subLabel?.[locale],
})

const localiseSolutions = (
  { title, intro, linkedActionRuleNames }: FootprintSourceSolutionsRow,
  locale: ISOSupportedLanguage
): FootprintSourceSolutionsDefinition => ({
  title: title[locale],
  intro: {
    targeted: intro.targeted[locale],
    everyone: intro.everyone[locale],
    none: intro.none[locale],
  },
  linkedActionRuleNames,
})
