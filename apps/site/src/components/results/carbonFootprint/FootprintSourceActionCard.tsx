import { ImpactTag } from '@/components/actions/ImpactTag'
import ArrowNarrowRightIcon from '@/components/icons/ArrowNarrowRightIcon'
import Link from '@/components/Link'
import { getActionHref } from '@/helpers/actions/getActionHref'
import type { PersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'

/**
 * An action shown in a footprint source: its title, the catalogue's impact tag
 * and a link to its page. Rendered on the server, as `ImpactTag` is.
 */
export default async function FootprintSourceActionCard({
  action,
}: {
  action: PersonalizedAction
}) {
  const href = await getActionHref({ action })

  return (
    <Link
      href={href}
      className="hover:border-primary-300 focus-visible:ring-primary-700 flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4 no-underline focus:outline-hidden focus-visible:ring-2">
      <span className="flex flex-col items-start gap-2">
        <span className="text-default text-base/normal font-bold">
          {action.title}
        </span>
        <ImpactTag impact={action.assessment?.impact} />
      </span>
      <ArrowNarrowRightIcon className="text-primary-700 h-3 shrink-0" />
    </Link>
  )
}
