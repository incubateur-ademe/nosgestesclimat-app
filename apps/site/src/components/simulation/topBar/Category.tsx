import Emoji from '@/design-system/utils/Emoji'
import { getTextDarkColor } from '@/helpers/getCategoryColorClass'
import { useRule } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { cn } from 'cn'

export default function Category({ category }: { category: DottedName }) {
  const { icons, title } = useRule(category)

  return (
    <div>
      <h1
        className={cn(
          'mb-0 text-base font-bold lg:text-lg',
          getTextDarkColor(category)
        )}>
        {icons && (
          <span className="mr-2">
            <Emoji>{icons}</Emoji>
          </span>
        )}
        {title}
      </h1>
    </div>
  )
}
