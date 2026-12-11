import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import { getLocale } from '@/helpers/getLocale'
import type { AssessmentStatus } from '@nosgestesclimat/core/features/actions/services/get-personalized-actions-catalogue.service'
import { cn } from 'cn'
import type { ReactNode } from 'react'
import Trans from '../translation/trans/TransServer'
import { shouldDisplayComputationInProgressText } from './utils/shouldDisplayComputationInProgressText'

const variantClassNames = {
  outlined:
    'rounded-xl border border-slate-200 bg-white p-2 py-1.5 text-xs/none!',
  /** Green, without border, as on the results page's footprint sources */
  tinted:
    'bg-logement-50 text-logement-800 rounded-md px-2 py-1 text-xs/4 tabular-nums',
}

export type ImpactTagVariant = keyof typeof variantClassNames

export interface ImpactTagProps extends React.ComponentPropsWithoutRef<'span'> {
  impact?: number
  assessmentStatus?: AssessmentStatus | null
  variant?: ImpactTagVariant
  /** Shown instead of the impact */
  label?: ReactNode
}

export async function ImpactTag({
  impact,
  className,
  assessmentStatus,
  variant = 'outlined',
  label,
  ...rest
}: ImpactTagProps) {
  const locale = await getLocale()

  let text

  if (label) {
    text = label
  } else if (
    assessmentStatus &&
    shouldDisplayComputationInProgressText(assessmentStatus)
  ) {
    text = (
      <Trans i18nKey="actions.components.actionCard.impactAssessmentInProgress">
        En cours de calcul
      </Trans>
    )
  } else if (typeof impact === 'number' && impact < 100) {
    const { formattedValue, unit } = formatFootprint(-100, {
      locale,
      shouldUseAbbreviation: true,
      metric: 'carbone',
      unit: 't',
    })
    text = (
      <Trans
        i18nKey="actions.components.actionCard.lowImpactTag"
        values={{ formattedValue, unit }}>
        Moins de {'{{formattedValue}}'} {'{{unit}}'} CO<sub>2</sub>e / an
      </Trans>
    )
  } else if (typeof impact === 'number') {
    const { formattedValue, unit } = formatFootprint(-1 * impact, {
      locale,
      shouldUseAbbreviation: true,
      metric: 'carbone',
      unit: 't',
    })
    text = (
      <Trans
        i18nKey="actions.components.actionCard.impactTag"
        values={{ formattedValue, unit }}>
        Jusqu'à {'{{formattedValue}}'} {'{{unit}}'} CO<sub>2</sub>e / an
      </Trans>
    )
  } else {
    text = (
      <Trans i18nKey="actions.components.actionCard.noImpactTag">
        Impact non quantifiable
      </Trans>
    )
  }

  return (
    <span
      className={cn(
        'inline-block font-bold whitespace-nowrap',
        variantClassNames[variant],
        className
      )}
      {...rest}>
      {text}
    </span>
  )
}
