import type { Locale } from '@/i18nConfig'
import type {
  FootprintSourceEquivalence,
  FootprintSourceEquivalent,
} from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { formatCarbonInTonnes } from './footprintSources'

const PICTOGRAMS_URL = 'https://impactco2.fr/icons'

export interface EquivalenceAmountDisplay {
  /** Impact CO₂ pictogram */
  pictogramUrl: string
  /** « 1 000 km », « 32 allers-retours » */
  amount: string
  /** « en voiture thermique, seul » */
  subLabel?: string
}

export interface EquivalenceDisplay {
  reference: EquivalenceAmountDisplay & {
    /** « 0,2 t », like the amounts on action cards */
    footprint: string
  }
  equivalents: [EquivalenceAmountDisplay, EquivalenceAmountDisplay]
}

export function getEquivalenceDisplay(
  { reference, equivalents: [first, second] }: FootprintSourceEquivalence,
  locale: Locale
): EquivalenceDisplay {
  return {
    reference: {
      pictogramUrl: pictogramUrl(reference.impactCo2Slug),
      amount: reference.label,
      subLabel: reference.subLabel,
      footprint: formatCarbonInTonnes(reference.footprintInKg, locale),
    },
    equivalents: [toAmount(first, locale), toAmount(second, locale)],
  }
}

const pictogramUrl = (slug: string) => `${PICTOGRAMS_URL}/${slug}.svg`

/** The rounded count with its unit in the matching singular or plural form */
function toAmount(
  { impactCo2Slug, count, unit, subLabel }: FootprintSourceEquivalent,
  locale: Locale
): EquivalenceAmountDisplay {
  const rounded = roundCount(count)
  const form = new Intl.PluralRules(locale).select(rounded)
  return {
    pictogramUrl: pictogramUrl(impactCo2Slug),
    amount: `${new Intl.NumberFormat(locale).format(rounded)} ${form === 'one' ? unit.one : unit.other}`,
    subLabel,
  }
}

/** 1 decimal below 10, whole below 1 000, then to the nearest hundred */
function roundCount(count: number): number {
  if (count < 10) return Math.round(count * 10) / 10
  if (count < 1000) return Math.round(count)
  return Math.round(count / 100) * 100
}
