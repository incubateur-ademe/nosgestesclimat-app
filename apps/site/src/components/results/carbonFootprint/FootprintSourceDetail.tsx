'use client'

import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import FootprintSourceMarkdown from './FootprintSourceMarkdown'

export type FootprintSourceEntry = FootprintSources['sources'][number]

interface Props {
  entry: FootprintSourceEntry
}

/** An opened footprint source: two columns on desktop, stacked on mobile */
export default function FootprintSourceDetail({ entry }: Props) {
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-10">
      <ImpactColumn entry={entry} />
      <SolutionsColumn entry={entry} />
    </div>
  )
}

/** Why the source weighs what it weighs */
function ImpactColumn({ entry: { source } }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-lg leading-tight font-bold">{source.impact.title}</h3>
      <FootprintSourceMarkdown>{source.impact.text}</FootprintSourceMarkdown>
    </div>
  )
}

/** What the participant can do about it */
function SolutionsColumn({ entry: { source } }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-lg leading-tight font-bold">
        {source.solutions.title}
      </h3>
    </div>
  )
}
