import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import type { Locale } from '@/i18nConfig'
import type { ImpactCo2Slug } from '@nosgestesclimat/core/features/impact-co2/data/slugs'
import type {
  FootprintSourceEquivalence,
  FootprintSourceEquivalenceItem,
} from '@nosgestesclimat/core/features/simulations/types/footprint-source'

export interface EquivalenceAmountDisplay {
  /** Impact CO₂ slug shown as a pictogram by ICO2Icon */
  impactCo2Slug: ImpactCo2Slug
  /** « 1 000 km », « 32 allers-retours » */
  amount: string
  /** « en voiture thermique, seul » */
  subLabel?: string
}

export interface EquivalenceDisplay {
  reference: EquivalenceAmountDisplay & {
    /** « 0,2 t », « 150 kg »: in the unit that fits, abbreviated */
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
      // The catalogue picks the reference's displayed quantity itself (e.g.
      // « 1 café par jour » for 365 coffees), so it is not rounded — only the
      // computed equivalents are
      ...toAmount(
        reference,
        reference.quantityDisplay ?? reference.quantity,
        locale
      ),
      footprint: formatFootprintAmount(reference.footprintInKg, locale),
    },
    equivalents: [
      toAmount(first, roundQuantity(first.quantity), locale),
      toAmount(second, roundQuantity(second.quantity), locale),
    ],
  }
}

function formatFootprintAmount(kg: number, locale: Locale): string {
  const { formattedValue, unit } = formatFootprint(kg, {
    locale,
    metric: 'carbone',
    unit: 'auto',
    shouldUseAbbreviation: true,
  })
  return `${formattedValue} ${unit}`
}

/**
 * The number with its unit in the matching singular or plural form:
 * « 1 aller-retour », « 32 allers-retours ». Plural is picked from the rounded
 * number, i.e. the one the user actually sees.
 */
function toAmount(
  { impactCo2Slug, unit, subLabel }: FootprintSourceEquivalenceItem,
  number: number,
  locale: Locale
): EquivalenceAmountDisplay {
  const form = new Intl.PluralRules(locale).select(number)
  return {
    impactCo2Slug,
    amount: `${new Intl.NumberFormat(locale).format(number)} ${form === 'one' ? unit.one : unit.other}`,
    subLabel,
  }
}

/**
 * Rounds a raw equivalent quantity for display. Quantities arrive unrounded —
 * footprintInKg ÷ kg CO₂e per unit, e.g. 2134.728 km or 0.837 repas — so:
 * - below 10, keep 1 decimal (« 0,8 repas »): a whole number would collapse
 *   to 0 or 1 and lose all meaning;
 * - 10 and above, round to a whole number (« 213 km », « 2 134 km » —
 *   `Intl.NumberFormat` in `toAmount` adds the thousands separator).
 */
function roundQuantity(quantity: number): number {
  if (quantity < 10) return Math.round(quantity * 10) / 10
  return Math.round(quantity)
}
