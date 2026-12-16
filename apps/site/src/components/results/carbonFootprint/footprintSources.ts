import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import type { Locale } from '@/i18nConfig'
import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'

// Under 0.5 %, a share would round to « 0 % »
const MIN_DISPLAYED_SHARE = 0.005

export interface FootprintSourceAmount {
  /** « 2,3 tonnes », « 460 kg » */
  label: string
  /** Bar length, in percent of the largest visible value */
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
 * order. Bars are scaled on the visible rows only, so that the longest visible
 * bar fills its row.
 */
export function getFootprintSourceRows({
  footprintSources: { total, sources },
  locale,
  t,
  visibleCount,
}: {
  footprintSources: FootprintSources
  locale: Locale
  /** Translates « tonne » and « tonnes » */
  t: (key: string) => string
  visibleCount: number
}): FootprintSourceDisplayRow[] {
  const visibleSources = sources.slice(0, visibleCount)

  const scaleMaxKg = Math.max(
    0,
    ...visibleSources.flatMap(({ source, value }) => [value, source.average])
  )

  const toAmount = (kg: number): FootprintSourceAmount => ({
    label: formatAmount(kg, locale, t),
    percent: scaleMaxKg > 0 ? (kg / scaleMaxKg) * 100 : 0,
  })

  return visibleSources.map(({ source, value }) => ({
    id: source.id,
    title: source.title,
    note: source.note,
    isSameForEveryone: source.isSameForEveryone,
    share: formatShare(footprintShareOf(value, total), locale),
    value: toAmount(value),
    average: toAmount(source.average),
  }))
}

/** The source's share of the total footprint, between 0 and 1 */
export function footprintShareOf(value: number, total: number): number {
  return total > 0 ? value / total : 0
}

/** In the unit that fits, tonnes spelled out: « 2,3 tonnes », « 460 kg » */
function formatAmount(
  kg: number,
  locale: Locale,
  t: (key: string) => string
): string {
  const { formattedValue, unit } = formatFootprint(kg, {
    locale,
    t,
    metric: 'carbone',
    unit: 'auto',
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
