import { MON_ESPACE_PATH } from '@/constants/urls/paths'
import type { Tendency } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { TrendingDown, TrendingUp } from 'lucide-react'
import Link from '../Link'
import Trans from '../translation/trans/TransServer'

export default function TendencyIndicator({
  tendency,
}: {
  tendency: Tendency
}) {
  const Icon = tendency === 'increase' ? TrendingUp : TrendingDown

  return (
    <Link
      href={MON_ESPACE_PATH}
      data-testid="tendency-indicator"
      className="text-default inline-flex items-center gap-1.5 text-sm font-medium decoration-slate-300 underline-offset-4 hover:decoration-current">
      <Icon
        aria-hidden="true"
        className={
          tendency === 'increase'
            ? 'size-5 text-red-700'
            : 'size-5 text-green-700'
        }
      />

      {tendency === 'increase' ? (
        <Trans i18nKey="carbonResults.tendency.increase">
          En hausse depuis votre dernier résultat
        </Trans>
      ) : (
        <Trans i18nKey="carbonResults.tendency.decrease">
          En baisse depuis votre dernier résultat
        </Trans>
      )}
    </Link>
  )
}
