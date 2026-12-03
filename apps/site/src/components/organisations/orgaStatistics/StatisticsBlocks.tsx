'use client'

import Trans from '@/components/translation/trans/TransClient'
import { carboneMetric } from '@/constants/model/metric'
import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useLocale } from '@/hooks/useLocale'
import type { PollAnonymity } from '@nosgestesclimat/core/features/polls/types/poll'
import type { ComputedResults } from '@nosgestesclimat/core/features/simulations/validators/computed-results.schema'
import { ChartLine, Users } from 'lucide-react'
import ResultsSoonBanner from './statisticsBlocks/ResultsSoonBanner'

// Create a mock results object with the default carbon footprints values for each category
const mockResults = {
  carbone: {
    bilan: 8000,
    transport: 3000,
    logement: 1000,
    alimentation: 1000,
    divers: 500,
    'services sociétaux': 2000,
  },
}

export default function StatisticsBlocks({
  participantsCount,
  anonymity,
  computedResults,
  isAdmin,
  userFootprint,
}: {
  participantsCount: number
  anonymity: PollAnonymity
  computedResults?: ComputedResults | null
  isAdmin: boolean
  /** In kg, compared to the group average */
  userFootprint?: number
}) {
  const locale = useLocale()
  const { t } = useClientTranslation()

  const result = anonymity.isReached ? computedResults : mockResults

  if (!result) return null

  const average = result.carbone.bilan / participantsCount

  const { formattedValue, unit } = formatFootprint(average, {
    metric: carboneMetric,
    maximumFractionDigits: 1,
    localize: true,
    t,
  })

  return (
    <div className="grid w-full auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="bg-primary-100 rounded-2xl p-6 md:p-7">
        <p className="text-primary-800 mb-4 flex items-center gap-2 font-bold">
          <Users aria-hidden className="h-4 w-4" />
          <Trans>Participation</Trans>
        </p>
        <p className="text-primary-700 mb-2 text-5xl font-extrabold">
          {participantsCount.toLocaleString(locale)}
        </p>

        <p className="text-xl">
          {t('pollResults.participantsCount', 'Simulation terminée', {
            count: participantsCount,
            defaultValue_other: 'Simulations terminées',
            defaultValue_many: 'Simulations terminées',
          })}
        </p>
      </div>

      {!anonymity.isReached && (
        <ResultsSoonBanner isAdmin={isAdmin} anonymity={anonymity} />
      )}

      {
        // Display blocks only if simulations where fetched
        anonymity.isReached && !!computedResults && (
          <div className="bg-rainbow-rotation overflow-hidden rounded-2xl p-6 md:p-7">
            <p className="text-primary-800! mb-4 flex items-center gap-2 font-bold">
              <ChartLine aria-hidden className="h-4 w-4" />
              <Trans>Moyenne du groupe</Trans>
            </p>
            <p className="text-primary-700! mb-2 text-5xl font-extrabold">
              {formattedValue}{' '}
              <span className="text-base font-normal">
                {unit} CO₂e <Trans>/ an</Trans>
              </span>
            </p>

            <p className="text-xl">
              <Trans>Empreinte carbone moyenne</Trans>
            </p>

            {userFootprint !== undefined && (
              <UserComparison userFootprint={userFootprint} average={average} />
            )}
          </div>
        )
      }
    </div>
  )
}

function UserComparison({
  userFootprint,
  average,
}: {
  userFootprint: number
  average: number
}) {
  const { t } = useClientTranslation()
  const format = (value: number) =>
    formatFootprint(value, {
      metric: carboneMetric,
      maximumFractionDigits: 1,
      t,
    })
  const user = format(userFootprint)
  const gap = format(Math.abs(userFootprint - average))
  const values = {
    value: `${user.formattedValue} ${user.unit}`,
    gap: `${gap.formattedValue} ${gap.unit}`,
  }

  return (
    <p className="text-secondary-800! mt-4 mb-0 inline-block rounded-full bg-white/75 px-3 py-1 text-sm">
      {userFootprint <= average
        ? t(
            'pollResults.userComparison.below',
            'Vous : {{value}}, soit {{gap}} de moins',
            values
          )
        : t(
            'pollResults.userComparison.above',
            'Vous : {{value}}, soit {{gap}} de plus',
            values
          )}
    </p>
  )
}
