'use client'

import { captureClickFootprintSourcesButton } from '@/constants/tracking/trackers'
import Button from '@/design-system/buttons/Button'
import Badge from '@/design-system/layout/Badge'
import Title from '@/design-system/layout/Title'
import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { Locale } from '@/i18nConfig'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { FootprintSources } from '@nosgestesclimat/core/features/footprint-sources/types/footprint-source'
import { cn } from 'cn'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import {
  getFootprintSourceRows,
  type FootprintSourceAmount,
} from './footprintSources'

const DEFAULT_VISIBLE_COUNT = 3
const VISIBLE_COUNT_STEP = 5

const SECTION_TITLE_ID = 'footprint-sources-title'
const LIST_ID = 'footprint-sources-list'

interface Props {
  footprintSources: NonNullable<FootprintSources>
  locale: Locale
}

export default function FootprintSourcesSection({
  footprintSources,
  locale,
}: Props) {
  const { t } = useClientTranslation()

  const [visibleCount, setVisibleCount] = useState(DEFAULT_VISIBLE_COUNT)

  const rows = getFootprintSourceRows({
    footprintSources,
    locale,
    visibleCount,
  })

  const sectionRef = useRef<HTMLElement>(null)
  const rowRefs = useRef<(HTMLLIElement | null)[]>([])

  const rankLabels = [
    t('results.footprintSources.rank.first', '1er poste'),
    t('results.footprintSources.rank.second', '2e poste'),
    t('results.footprintSources.rank.third', '3e poste'),
  ]

  const youLabel = t('results.footprintSources.you', 'Vous')
  const averageLabel = t('results.footprintSources.average', 'Moyenne')

  // Tonnes are spelled out for screen readers
  const spokenAmount = ({ label, kg, unit }: FootprintSourceAmount) => {
    if (unit === 'kg') return label

    const { formattedValue, unit: spokenUnit } = formatFootprint(kg, {
      locale,
      t,
      metric: 'carbone',
      unit: 't',
    })
    return `${formattedValue} ${spokenUnit}`
  }

  const totalCount = footprintSources.sources.length
  const shownCount = rows.length
  const areAllRowsShown = shownCount === totalCount
  const counter = { visible: shownCount, total: totalCount }

  const handleClick = () => {
    if (areAllRowsShown) {
      trackEvent(captureClickFootprintSourcesButton({ action: 'collapse' }))
      setVisibleCount(DEFAULT_VISIBLE_COUNT)
      sectionRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
        block: 'start',
      })
      return
    }

    trackEvent(captureClickFootprintSourcesButton({ action: 'expand' }))
    // Rendered right away so that focus moves to the first newly shown row
    flushSync(() => {
      setVisibleCount(shownCount + VISIBLE_COUNT_STEP)
    })
    rowRefs.current[shownCount]?.focus()
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby={SECTION_TITLE_ID}
      className="mb-8 scroll-mt-4 md:mb-12">
      <Title tag="h2" size="md" id={SECTION_TITLE_ID} className="mb-8">
        {t('results.footprintSources.title', 'D’où vient votre empreinte ?')}
      </Title>

      <ul id={LIST_ID} className="flex flex-col gap-6">
        {rows.map((row, index) => {
          const rankLabel = rankLabels[index] as string | undefined

          return (
            <li
              key={row.id}
              ref={(element) => {
                rowRefs.current[index] = element
              }}
              tabIndex={-1}
              className={cn(
                'border-primary-100 relative rounded-xl border-2 bg-white p-4 outline-none',
                'focus-visible:ring-primary-700 focus-visible:ring-2',
                rankLabel && 'pt-6'
              )}>
              <span className="sr-only">
                {rankLabel && `${rankLabel}. `}
                {t(
                  'results.footprintSources.row.label',
                  '{{title}} : {{share}} de votre empreinte. Vous : {{value}}. Moyenne : {{average}}.',
                  {
                    title: row.title,
                    share: row.share,
                    value: spokenAmount(row.value),
                    average: spokenAmount(row.average),
                  }
                )}
              </span>

              <div aria-hidden="true">
                {rankLabel && (
                  <Badge
                    tag="span"
                    size="sm"
                    color="primary"
                    className="absolute -top-3 left-4 font-bold">
                    {rankLabel}
                  </Badge>
                )}

                <div className="mb-3 flex items-baseline justify-between gap-4">
                  <span className="font-bold">{row.title}</span>
                  <span className="text-primary-700 shrink-0 text-lg font-bold">
                    {row.share}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <SourceBar
                    name={youLabel}
                    amount={row.value}
                    barClassName="bg-primary-600"
                    valueClassName="text-primary-700 font-bold"
                  />
                  <SourceBar
                    name={averageLabel}
                    amount={row.average}
                    barClassName="bg-gray-300"
                    valueClassName="text-gray-700"
                  />
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {totalCount > DEFAULT_VISIBLE_COUNT && (
        <div className="mt-6 flex justify-center">
          <Button
            variant="outlined"
            size="sm"
            aria-controls={LIST_ID}
            onClick={handleClick}>
            {areAllRowsShown ? (
              <>
                {t(
                  'results.footprintSources.button.collapse',
                  'Masquer les autres postes'
                )}
                <span aria-hidden="true" className="ml-1">
                  ↑
                </span>
              </>
            ) : (
              <>
                <span className="md:hidden">
                  {t(
                    'results.footprintSources.button.expandShort',
                    'Voir plus de postes ({{visible}}/{{total}})',
                    counter
                  )}
                </span>
                <span className="hidden md:inline">
                  {t(
                    'results.footprintSources.button.expand',
                    'Voir plus de postes composant mon empreinte carbone ({{visible}}/{{total}})',
                    counter
                  )}
                </span>
              </>
            )}
          </Button>
        </div>
      )}
    </section>
  )
}

function SourceBar({
  name,
  amount,
  barClassName,
  valueClassName,
}: {
  name: string
  amount: FootprintSourceAmount
  barClassName: string
  valueClassName: string
}) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-16 shrink-0 md:w-20">{name}</span>
      <div className="h-3 flex-1">
        <div
          className={cn('h-full rounded-full', barClassName)}
          style={{ width: `${amount.percent}%` }}
        />
      </div>
      <span className={cn('w-14 shrink-0 text-right', valueClassName)}>
        {amount.label}
      </span>
    </div>
  )
}
