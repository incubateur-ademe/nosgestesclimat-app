'use client'

import CheckCircleIcon from '@/components/icons/status/CheckCircleIcon'
import Trans from '@/components/translation/trans/TransClient'
import Alert from '@/design-system/alert/Alert'
import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useLocale } from '@/hooks/useLocale'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { match } from 'ts-pattern'
import {
  computeFootprintUpdateDelta,
  consumeRefinedPreviousBilan,
} from './footprintUpdateDelta'

interface Props {
  simulationId: string
  currentBilan: number
}

export default function FootprintUpdatedBanner({
  simulationId,
  currentBilan,
}: Props) {
  const locale = useLocale()
  const { t } = useClientTranslation()
  const [previousBilan, setPreviousBilan] = useState<number | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const consumedRef = useRef<{
    simulationId: string
    previousBilan: number
  } | null>(null)

  useEffect(() => {
    // Preserve the consumed value across React StrictMode dev remounts.
    if (consumedRef.current?.simulationId === simulationId) {
      setPreviousBilan(consumedRef.current.previousBilan)
      return
    }

    const stored = consumeRefinedPreviousBilan(simulationId)
    if (stored !== null) {
      consumedRef.current = { simulationId, previousBilan: stored }
      setPreviousBilan(stored)
    }
  }, [simulationId])

  if (previousBilan === null || dismissed) return null

  const { direction, previousRoundedKg, currentRoundedKg, absDeltaRoundedKg } =
    computeFootprintUpdateDelta(previousBilan, currentBilan)

  const formatTonnes = (kg: number) => {
    const { formattedValue, unit } = formatFootprint(kg, {
      locale,
      t,
      metric: 'carbone',
      unit: 't',
    })
    return `${formattedValue} ${unit}`
  }

  const previousLabel = formatTonnes(previousRoundedKg)
  const currentLabel = formatTonnes(currentRoundedKg)
  const deltaLabel = formatTonnes(absDeltaRoundedKg)

  const title = (
    <Trans i18nKey="endpage.footprintUpdated.title">
      Votre empreinte carbone a été mise à jour
    </Trans>
  )

  return match(direction)
    .with('decrease', () => (
      <Alert
        role="status"
        data-testid="footprint-updated-banner"
        type="success"
        className="text-default mt-6 border border-green-700 bg-green-50 md:mt-8"
        icon={<TrendingDown className="size-5 text-green-700" />}
        title={title}
        onClose={() => setDismissed(true)}
        description={
          <Trans
            i18nKey="endpage.footprintUpdated.decrease"
            values={{
              previous: previousLabel,
              current: currentLabel,
              delta: deltaLabel,
            }}>
            Elle passe de {'{{previous}}'} à {'{{current}}'} de CO₂e / an, soit{' '}
            <strong className="font-bold text-green-700">
              –{'{{delta}}'}.
            </strong>
          </Trans>
        }
      />
    ))
    .with('increase', () => (
      <Alert
        role="status"
        data-testid="footprint-updated-banner"
        type="warning"
        className="text-default mt-6 border border-orange-700 bg-orange-50 md:mt-8"
        icon={<TrendingUp className="size-5 text-orange-700" />}
        title={title}
        onClose={() => setDismissed(true)}
        description={
          <Trans
            i18nKey="endpage.footprintUpdated.increase"
            values={{
              previous: previousLabel,
              current: currentLabel,
              delta: deltaLabel,
            }}>
            Elle passe de {'{{previous}}'} à {'{{current}}'} de CO₂e / an, soit{' '}
            <strong className="font-bold text-orange-700">
              +{'{{delta}}'}.
            </strong>
          </Trans>
        }
      />
    ))
    .with('unchanged', () => (
      <Alert
        role="status"
        data-testid="footprint-updated-banner"
        type="default"
        className="text-default border-primary-700 bg-primary-50 mt-6 border md:mt-8"
        icon={<CheckCircleIcon className="fill-primary-700 size-5" />}
        title={title}
        onClose={() => setDismissed(true)}
        description={
          <Trans
            i18nKey="endpage.footprintUpdated.unchanged"
            values={{ current: currentLabel }}>
            Elle reste à {'{{current}}'} de CO₂e / an.
          </Trans>
        }
      />
    ))
    .exhaustive()
}
