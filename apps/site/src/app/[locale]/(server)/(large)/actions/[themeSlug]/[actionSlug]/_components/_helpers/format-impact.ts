import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import type { Locale } from '@/i18nConfig'

/** Below this impact (in kg CO2e / year), the action is shown as "less than" */
const LOW_IMPACT_THRESHOLD = 100

/**
 * Formats an action's impact in tonnes. Below the threshold, only an upper
 * bound is displayed (`isLowImpact`).
 */
export function formatImpact(impact: number, locale: Locale) {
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
