/**
 * TEMPORARY — while the electricity PostHog survey is running.
 *
 * PostHog displays the survey on the
 * `survey_submission_PV_and_precise_electricity_input` event. The event is sent
 * when clicking "Suivant" with a situation holding a photovoltaics installation
 * with a positive autoconsumption share and a precise electricity input (annual
 * kWh or monthly bill). Navigation is not blocked.
 *
 * Remove together with its call in `Navigation`.
 */

import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Situation } from '@nosgestesclimat/simulator'
import { useCallback, useRef } from 'react'

const PV_PRESENT: DottedName =
  'logement . électricité . photovoltaique . présent'

const AUTOCONSUMPTION_SHARE: DottedName =
  'logement . électricité . photovoltaique . part autoconsommation'

const PRECISE_CONSUMPTION: DottedName =
  'logement . électricité . réseau . consommation précise'

const INVOICE_CONSUMPTION: DottedName =
  'logement . électricité . réseau . consommation via factures'

const ELECTRICITY_SURVEY_EVENT_NAME =
  'survey_submission_PV_and_precise_electricity_input'

/** The value when the input was actually filled with a positive amount. */
const positiveNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && value > 0 ? value : undefined

/**
 * Whether the situation matches the survey audience. The two consumption rules
 * exclude each other (one is applicable only in "conso exactes" mode, the other
 * in "conso via factures" mode), so either one carries the precise input. Only
 * answers present in the situation count: `part autoconsommation` defaults to
 * 30% and would otherwise always look positive.
 */
export function matchesElectricitySurveySituation(
  situation: Situation
): boolean {
  if (situation[PV_PRESENT] !== 'oui') return false

  if (positiveNumber(situation[AUTOCONSUMPTION_SHARE]) === undefined)
    return false

  return (
    positiveNumber(situation[PRECISE_CONSUMPTION]) !== undefined ||
    positiveNumber(situation[INVOICE_CONSUMPTION]) !== undefined
  )
}

export function useElectricitySurvey() {
  const simulator = useSimulator()
  const hasFiredRef = useRef(false)

  const captureElectricitySurvey = useCallback((): void => {
    if (hasFiredRef.current) return

    // Read the getter: the answer is committed before this runs.
    const { situation } = simulator

    if (!matchesElectricitySurveySituation(situation)) return

    hasFiredRef.current = true

    trackEvent({
      eventName: ELECTRICITY_SURVEY_EVENT_NAME,
      properties: {
        partAutoconsommation:
          positiveNumber(situation[AUTOCONSUMPTION_SHARE]) ?? null,
        consommationPrecise:
          positiveNumber(situation[PRECISE_CONSUMPTION]) ?? null,
        consommationViaFactures:
          positiveNumber(situation[INVOICE_CONSUMPTION]) ?? null,
      },
    })
  }, [simulator])

  return { captureElectricitySurvey }
}
