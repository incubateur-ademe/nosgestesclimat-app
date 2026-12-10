import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import { footprintSources } from '../data/footprint-sources/index.ts'
import type {
  FootprintSourceDefinition,
  FootprintSourceEquivalenceDefinition,
  FootprintSourceEquivalenceRow,
  FootprintSourceEquivalentDefinition,
  FootprintSourceEquivalentRow,
  FootprintSourceImpactDefinition,
  FootprintSourceImpactRow,
  FootprintSourceSolutionsDefinition,
  FootprintSourceSolutionsRow,
} from '../types/footprint-source.ts'

// kept async so the catalogue can move to the database without changing callers
export const findFootprintSources = async (
  locale: ISOSupportedLanguage = 'fr'
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<FootprintSourceDefinition[]> => {
  const isEn = locale === 'en'

  return footprintSources.map(
    ({ titleEn, noteEn, impact, solutions, ...source }) => ({
      ...source,
      title: isEn ? titleEn : source.title,
      note: isEn ? noteEn : source.note,
      impact: localiseImpact(impact, isEn),
      solutions: localiseSolutions(solutions, isEn),
      locale,
    })
  )
}

const localiseImpact = (
  { title, titleEn, text, textEn, equivalence }: FootprintSourceImpactRow,
  isEn: boolean
): FootprintSourceImpactDefinition => ({
  title: isEn ? titleEn : title,
  text: isEn ? textEn : text,
  ...(equivalence && {
    equivalence: localiseEquivalence(equivalence, isEn),
  }),
})

const localiseEquivalence = (
  {
    reference: { labelEn, subLabelEn, ...reference },
    equivalents: [first, second],
  }: FootprintSourceEquivalenceRow,
  isEn: boolean
): FootprintSourceEquivalenceDefinition => ({
  reference: {
    ...reference,
    label: isEn ? labelEn : reference.label,
    subLabel: isEn ? subLabelEn : reference.subLabel,
  },
  equivalents: [
    localiseEquivalent(first, isEn),
    localiseEquivalent(second, isEn),
  ],
})

const localiseEquivalent = (
  { unitEn, subLabelEn, ...equivalent }: FootprintSourceEquivalentRow,
  isEn: boolean
): FootprintSourceEquivalentDefinition => ({
  ...equivalent,
  unit: isEn ? unitEn : equivalent.unit,
  subLabel: isEn ? subLabelEn : equivalent.subLabel,
})

const localiseSolutions = (
  { title, titleEn, intro, linkedActionRuleIds }: FootprintSourceSolutionsRow,
  isEn: boolean
): FootprintSourceSolutionsDefinition => ({
  title: isEn ? titleEn : title,
  intro: {
    targeted: isEn ? intro.targetedEn : intro.targeted,
    everyone: isEn ? intro.everyoneEn : intro.everyone,
    none: isEn ? intro.noneEn : intro.none,
  },
  linkedActionRuleIds,
})
