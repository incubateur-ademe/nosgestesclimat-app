import { ImpactTag } from '@/components/actions/ImpactTag'
import { classesByTheme } from '@/components/actions/theme/constants/classesByTheme'
import Link from '@/components/Link'
import Trans from '@/components/translation/trans/TransServer'
import {
  baseClassNames,
  getVariantClassNames,
} from '@/design-system/buttons/buttonStyles'
import { getActionHref } from '@/helpers/actions/getActionHref'
import type { PersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import { cn } from 'cn'
import { ArrowRight } from 'lucide-react'

/**
 * An action shown in a footprint source: its title, the catalogue's impact tag
 * and « Voir l'action », the whole card linking to the action's page. On
 * mobile, an arrow replaces « Voir l'action ». Rendered on the server, as
 * `ImpactTag` is.
 */
export default async function FootprintSourceActionCard({
  action,
  isSameForEveryone,
}: {
  action: PersonalizedAction
  /** The source's emissions are everyone's: an action without impact is a collective one */
  isSameForEveryone?: boolean
}) {
  const href = await getActionHref({ from: 'fin', action })

  const impact = action.assessment?.impact
  const isCollective = isSameForEveryone && impact === undefined

  return (
    <Link
      href={href}
      className={cn(
        'group focus-visible:ring-primary-700 relative grid gap-2.5 rounded-xl border border-l-8 bg-white p-4 no-underline focus:outline-hidden focus-visible:ring-2 md:p-6',
        classesByTheme[action.theme.key].planCard
      )}>
      <span className="text-default text-sm leading-snug font-bold md:text-base">
        {action.title}
      </span>

      <span className="flex min-h-7 flex-wrap items-center justify-between gap-2.5 max-md:pr-10">
        {isCollective ? (
          <ImpactTag
            variant="tinted"
            className="bg-servicessocietaux-50 text-servicessocietaux-800"
            label={
              <Trans i18nKey="results.footprintSources.action.collective">
                Action collective
              </Trans>
            }
          />
        ) : (
          <ImpactTag variant="tinted" impact={impact} />
        )}

        <span
          className={cn(
            baseClassNames,
            getVariantClassNames('filled', 'primary'),
            'group-hover:border-primary-800 group-hover:bg-primary-800 min-h-9 gap-2 px-3.5 py-1.5 text-sm max-md:hidden'
          )}>
          <Trans i18nKey="actions.components.actionCard.highlighted.link">
            Voir l'action
          </Trans>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </span>
      </span>

      <span
        aria-hidden="true"
        className="bg-primary-700 group-hover:bg-primary-800 absolute right-4 bottom-4 flex size-7 items-center justify-center rounded-full text-white md:hidden">
        <ArrowRight className="size-4" />
      </span>
    </Link>
  )
}
