import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import type { Locale } from '@/i18nConfig'

/** Below this impact (in kg CO2e / year), the action is shown as "less than" */
const LOW_IMPACT_THRESHOLD = 100

export interface FormattedImpact {
  formattedValue: string
  unit: string
  /** The impact is below the threshold: only an upper bound is displayed */
  isLowImpact: boolean
}

export function formatImpact(impact: number, locale: Locale): FormattedImpact {
  const { formattedValue, unit } = formatFootprint(
    -1 * Math.max(impact, LOW_IMPACT_THRESHOLD),
    {
      locale,
      metric: 'carbone',
      unit: 't',
    }
  )

  return {
    formattedValue,
    unit: unit ?? '',
    isLowImpact: impact < LOW_IMPACT_THRESHOLD,
  }
}
