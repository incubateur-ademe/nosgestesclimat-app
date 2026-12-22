'use client'

import Trans from '@/components/translation/trans/TransClient'
import { cn } from 'cn'
import type { HousingMembersSummaryData } from './housingMembersQuestion/useHousingMembersQuestion'

interface Props {
  summary: HousingMembersSummaryData
  className?: string
}

export default function HousingMembersSummary({ summary, className }: Props) {
  return (
    <div
      data-testid="housing-members-summary"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        'border-primary-300 bg-primary-50 sticky bottom-20 z-30 w-full rounded-2xl border px-4 py-3 shadow-md',
        className
      )}>
      {summary.status === 'incomplete' ? (
        <p className="text-primary-700 text-sm font-medium">
          <Trans i18nKey="housingMembers.summary.incomplete">
            Complétez la fréquence de chaque personne ajoutée pour calculer le
            total.
          </Trans>
        </p>
      ) : (
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
          <strong className="text-primary-700 text-xl">
            {summary.totalLabel}{' '}
            <Trans i18nKey="housingMembers.summary.total">
              personnes au total
            </Trans>
          </strong>
          <span className="text-default text-sm">
            <Trans i18nKey="housingMembers.summary.personalShare">
              Votre part personnelle du logement :
            </Trans>{' '}
            <strong>{summary.personalShareLabel}</strong>
          </span>
          {summary.status === 'inherited' ? (
            <span className="text-primary-600 text-xs sm:ml-auto">
              <Trans i18nKey="housingMembers.summary.inheritedNotice">
                Valeur existante conservée jusqu’à modification.
              </Trans>
            </span>
          ) : null}
        </div>
      )}
    </div>
  )
}
