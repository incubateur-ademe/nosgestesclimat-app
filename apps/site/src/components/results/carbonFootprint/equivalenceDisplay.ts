import type { Locale } from '@/i18nConfig'
import type {
  FootprintSourceEquivalence,
  FootprintSourceEquivalenceItem,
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
      ...toAmount(
        reference,
        reference.quantityDisplay ?? reference.quantity,
        locale
      ),
      footprint: formatCarbonInTonnes(reference.footprintInKg, locale),
    },
    equivalents: [
      toAmount(first, roundQuantity(first.quantity), locale),
      toAmount(second, roundQuantity(second.quantity), locale),
    ],
  }
}

const pictogramUrl = (slug: string) => `${PICTOGRAMS_URL}/${slug}.svg`

/** The number with its unit in the matching singular or plural form */
function toAmount(
  { impactCo2Slug, unit, subLabel }: FootprintSourceEquivalenceItem,
  number: number,
  locale: Locale
): EquivalenceAmountDisplay {
  const form = new Intl.PluralRules(locale).select(number)
  return {
    pictogramUrl: pictogramUrl(impactCo2Slug),
    amount: `${new Intl.NumberFormat(locale).format(number)} ${form === 'one' ? unit.one : unit.other}`,
    subLabel,
  }
}

/** 1 decimal below 10, whole below 1 000, then to the nearest hundred */
function roundQuantity(quantity: number): number {
  if (quantity < 10) return Math.round(quantity * 10) / 10
  if (quantity < 1000) return Math.round(quantity)
  return Math.round(quantity / 100) * 100
}
