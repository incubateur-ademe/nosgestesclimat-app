'use client'

import type { FunFacts } from '@incubateur-ademe/nosgestesclimat'
import { cn } from 'cn'
import { defaultFunFactsRules } from './funFacts/FunFactCard'
import FunFactsItem from './funFacts/FunFactsItem'

export default function FunFactsBlock({
  funFacts,
  className,
}: {
  funFacts?: FunFacts | null
  className?: string
}) {
  if (!funFacts) return null

  return (
    <ul className={cn('grid grid-cols-1 gap-3 sm:grid-cols-3', className)}>
      {Object.entries(defaultFunFactsRules).map(([funFactKey, dottedName]) => (
        <FunFactsItem
          key={funFactKey}
          funFactKey={funFactKey}
          dottedName={dottedName}
          funFacts={funFacts}
          variant="card"
        />
      ))}
    </ul>
  )
}
