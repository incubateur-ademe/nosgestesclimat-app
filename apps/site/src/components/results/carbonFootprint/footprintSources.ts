import type { Locale } from '@/i18nConfig'
import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'

// From 995 kg a value reads « 1,0 t », below it reads « xxx kg »
const TONNES_THRESHOLD_KG = 995

// Under 0.5 %, a share would round to « 0 % »
const MIN_DISPLAYED_SHARE = 0.005

export interface FootprintSourceAmount {
  /** « 2,3 t » or « 450 kg » */
  label: string
  /** The displayed value, back in kg */
  amountInKg: number
  unit: 't' | 'kg'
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
    value: roundAmount(value),
    average: roundAmount(source.average),
  }))

  const scaleMaxKg = Math.max(
    0,
    ...amounts.flatMap(({ value, average }) => [
      value.amountInKg,
      average.amountInKg,
    ])
  )

  const toAmount = ({ amountInKg, unit, amount }: RoundedAmount) => {
    const formattedAmount = amount.toLocaleString(locale, {
      minimumFractionDigits: unit === 't' ? 1 : 0,
      maximumFractionDigits: unit === 't' ? 1 : 0,
    })
    return {
      label: `${formattedAmount} ${unit}`,
      amountInKg,
      unit,
      percent: scaleMaxKg > 0 ? (amountInKg / scaleMaxKg) * 100 : 0,
    }
  }

  return visibleSources.map(({ source, value }, index) => ({
    id: source.id,
    title: source.title,
    note: source.note,
    isSameForEveryone: source.isSameForEveryone,
    share: formatShare(total > 0 ? value / total : 0, locale),
    value: toAmount(amounts[index].value),
    average: toAmount(amounts[index].average),
  }))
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

interface RoundedAmount {
  /** The displayed value, back in kg */
  amountInKg: number
  unit: 't' | 'kg'
  /** The displayed number, in `unit` */
  amount: number
}

function roundAmount(kg: number): RoundedAmount {
  const roundedKg = Math.round(kg)

  if (roundedKg >= TONNES_THRESHOLD_KG) {
    // From the raw value, so that 1 049.6 kg reads « 1,0 t »
    const tenthsOfTonne = Math.round(kg / 100)
    return {
      amountInKg: tenthsOfTonne * 100,
      unit: 't',
      amount: tenthsOfTonne / 10,
    }
  }

  return { amountInKg: roundedKg, unit: 'kg', amount: roundedKg }
}
