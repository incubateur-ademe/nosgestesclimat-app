import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import { footprintSources } from '../data/footprint-sources/index.ts'
import type {
  FootprintSource,
  FootprintSourceImpact,
  FootprintSourceImpactRow,
  FootprintSourceSolutions,
  FootprintSourceSolutionsRow,
} from '../types/footprint-source.ts'

// kept async so the catalogue can move to the database without changing callers
export const findFootprintSources = async (
  locale: ISOSupportedLanguage = 'fr'
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<FootprintSource[]> => {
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
  { title, titleEn, text, textEn }: FootprintSourceImpactRow,
  isEn: boolean
): FootprintSourceImpact => ({
  title: isEn ? titleEn : title,
  text: isEn ? textEn : text,
})

const localiseSolutions = (
  { title, titleEn, intro, linkedActions }: FootprintSourceSolutionsRow,
  isEn: boolean
): FootprintSourceSolutions => ({
  title: isEn ? titleEn : title,
  intro: {
    targeted: isEn ? intro.targetedEn : intro.targeted,
    everyone: isEn ? intro.everyoneEn : intro.everyone,
    none: isEn ? intro.noneEn : intro.none,
  },
  linkedActions,
})
