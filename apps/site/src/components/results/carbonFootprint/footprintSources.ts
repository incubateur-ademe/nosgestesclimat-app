import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import type { Locale } from '@/i18nConfig'
import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'

// Under 0.5 %, a share would round to « 0 % »
const MIN_DISPLAYED_SHARE = 0.005

export interface FootprintSourceAmount {
  /** « 2,3 t », like the amounts on action cards */
  label: string
  /** The displayed value, back in kg */
  amountInKg: number
  /** Bar length, in percent of the largest displayed value */
  percent: number
}

export interface FootprintSourceDisplayRow {
  id: string
  title: string
  /** « Hors vêtements et appareils numériques » */
  note?: string
  /** Shown greyed out, against no average of its own */
  isSameForEveryone?: boolean
  /** Share of the total footprint, « 23 % » or « <1 % » */
  share: string
  value: FootprintSourceAmount
  average: FootprintSourceAmount
}

/**
 * Display data of the first `visibleCount` footprint sources, in the given
 * order. Bars are scaled on the values as displayed, so that two values
 * reading the same get the same length, and on the visible rows only, so that
 * the longest visible bar fills its row.
 */
export function getFootprintSourceRows({
  footprintSources: { total, sources },
  locale,
  visibleCount,
}: {
  footprintSources: FootprintSources
  locale: Locale
  visibleCount: number
}): FootprintSourceDisplayRow[] {
  const visibleSources = sources.slice(0, visibleCount)

  const amounts = visibleSources.map(({ source, value }) => ({
    value: toDisplayedKg(value),
    average: toDisplayedKg(source.average),
  }))

  const scaleMaxKg = Math.max(
    0,
    ...amounts.flatMap(({ value, average }) => [value, average])
  )

  const toAmount = (amountInKg: number): FootprintSourceAmount => ({
    label: formatCarbonInTonnes(amountInKg, locale),
    amountInKg,
    percent: scaleMaxKg > 0 ? (amountInKg / scaleMaxKg) * 100 : 0,
  })

  return visibleSources.map(({ source, value }, index) => ({
    id: source.id,
    title: source.title,
    note: source.note,
    isSameForEveryone: source.isSameForEveryone,
    share: formatShare(footprintShareOf(value, total), locale),
    value: toAmount(amounts[index].value),
    average: toAmount(amounts[index].average),
  }))
}

/** The source's share of the total footprint, between 0 and 1 */
export function footprintShareOf(value: number, total: number): number {
  return total > 0 ? value / total : 0
}

/** « 2,3 t », the `formatFootprint` call `ImpactTag` makes on action cards */
export function formatCarbonInTonnes(kg: number, locale: Locale): string {
  const { formattedValue, unit } = formatFootprint(kg, {
    locale,
    metric: 'carbone',
    unit: 't',
    shouldUseAbbreviation: true,
  })
  return `${formattedValue} ${unit}`
}

function formatShare(ratio: number, locale: Locale): string {
  const format = (value: number) =>
    value.toLocaleString(locale, { style: 'percent', maximumFractionDigits: 0 })

  // A non-zero share must never read as « 0 % »
  if (ratio > 0 && ratio < MIN_DISPLAYED_SHARE) {
    return `<${format(0.01)}`
  }
  return format(ratio)
}

/**
 * The value as `formatFootprint` displays it, in tonnes with one decimal, back
 * in kg. The label is formatted from it, so that two values reading the same
 * share it, and so their bar length.
 */
function toDisplayedKg(kg: number): number {
  return Math.round(kg / 100) * 100
}
