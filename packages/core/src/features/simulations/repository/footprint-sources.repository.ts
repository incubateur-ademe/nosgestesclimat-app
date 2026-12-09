import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import { footprintSources } from '../data/footprint-sources/index.ts'
import type { FootprintSource } from '../types/footprint-source.ts'

// kept async so the catalogue can move to the database without changing callers
export const findFootprintSources = async (
  locale: ISOSupportedLanguage = 'fr'
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<FootprintSource[]> => {
  return footprintSources.map(({ titleEn, noteEn, ...source }) => ({
    ...source,
    title: locale === 'en' ? titleEn : source.title,
    note: locale === 'en' ? noteEn : source.note,
    locale,
  }))
}
