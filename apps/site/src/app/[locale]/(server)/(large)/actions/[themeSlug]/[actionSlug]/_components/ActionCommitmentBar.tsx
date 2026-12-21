import CommitToActionButton from '@/components/actions/highlightedActionCard/CommitToActionButton'
import { classesByTheme } from '@/components/actions/theme/constants/classesByTheme'
import Trans from '@/components/translation/trans/TransServer'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import type { Locale } from '@/i18nConfig'
import type { MaybePersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import { cn } from 'cn'
import { formatImpact } from './_helpers/format-impact'

interface Props {
  action: MaybePersonalizedAction
  locale: Locale
}

/**
 * Floating pill kept at the bottom of the viewport while the action is read:
 * the impact stays in sight next to the button adding the action to the plan.
 * The spacer keeps the end of the page from being hidden behind it.
 */
export async function ActionCommitmentBar({ action, locale }: Props) {
  if (!action.assessment) return null

  const { t } = await getServerTranslation()
  const { impact } = action.assessment
  const impactColor = classesByTheme[action.theme.key].header

  return (
    <>
      <div aria-hidden="true" className="h-24" />
      <div
        role="region"
        aria-label={t(
          'actions.detailPage.commitmentBar.ariaLabel',
          'Ajouter cette action à mon plan'
        )}
        className={cn(
          'fixed right-3 bottom-3 left-3 z-10 flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1.5 shadow-[0_8px_28px_rgba(15,23,42,0.16)] sm:right-auto sm:bottom-6 sm:left-1/2 sm:max-w-[calc(100%-1.5rem)] sm:-translate-x-1/2',
          impact ? 'justify-between' : 'justify-center'
        )}>
        {impact ? (
          <>
            <p className="mb-0 flex items-center gap-2.5 py-2 pr-1 pl-3.5 text-[13px] whitespace-nowrap text-slate-600 sm:pr-4.5 sm:text-sm">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`hidden size-5 sm:block ${impactColor}`}>
                <path d="M12 5v14" />
                <path d="M19 12l-7 7-7-7" />
              </svg>
              <span>
                <b className={`hidden sm:inline ${impactColor}`}>
                  <Trans i18nKey="actions.detailPage.impact.title">
                    Réduction max sur votre empreinte
                  </Trans>
                  {' · '}
                </b>
                <ImpactValue
                  impact={impact}
                  locale={locale}
                  className={impactColor}
                />
              </span>
            </p>
            <span
              aria-hidden="true"
              className="hidden h-7 w-px bg-slate-200 sm:block"
            />
          </>
        ) : null}
        <CommitToActionButton
          buttonVariant="filled"
          className="min-h-11 w-auto shrink-0 sm:ml-1.5 md:w-auto"
          action={action}
        />
      </div>
    </>
  )
}

function ImpactValue({
  impact,
  locale,
  className,
}: {
  impact: number
  locale: Locale
  className: string
}) {
  const { formattedValue, unit, isLowImpact } = formatImpact(impact, locale)

  return (
    <>
      {/* "<" stays outside of Trans, otherwise i18next escapes it */}
      {isLowImpact ? <b className={`text-base ${className}`}>{'< '}</b> : null}
      <Trans
        i18nKey="actions.detailPage.commitmentBar.impact"
        values={{ formattedValue, unit }}>
        <b className={`text-base ${className}`}>{'{{formattedValue}}'}</b>{' '}
        {'{{unit}}'} CO₂e / an
      </Trans>
    </>
  )
}
