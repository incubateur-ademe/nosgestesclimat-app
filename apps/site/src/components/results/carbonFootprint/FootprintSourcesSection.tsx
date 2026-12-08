'use client'

import DownArrow from '@/components/icons/DownArrow'
import { captureClickFootprintSourcesButton } from '@/constants/tracking/trackers'
import Button from '@/design-system/buttons/Button'
import Title from '@/design-system/layout/Title'
import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { Locale } from '@/i18nConfig'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { FootprintSources } from '@nosgestesclimat/core/features/footprint-sources/types/footprint-source'
import { cn } from 'cn'
import { useRef, useState, type CSSProperties } from 'react'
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
      // Rendered right away so that the scroll targets the collapsed layout
      flushSync(() => {
        setVisibleCount(DEFAULT_VISIBLE_COUNT)
      })
      document.getElementById(SECTION_TITLE_ID)?.scrollIntoView({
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
    <section aria-labelledby={SECTION_TITLE_ID} className="mb-8 md:mb-12">
      <Title
        tag="h2"
        size="md"
        id={SECTION_TITLE_ID}
        className="mb-8 scroll-mt-24 leading-tight font-bold md:mb-10">
        {t('results.footprintSources.title', 'D’où vient votre empreinte ?')}
      </Title>

      <ul id={LIST_ID} className="flex flex-col gap-4 pt-2 md:gap-6">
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
                'border-primary-100 bg-heroLightBackground relative rounded-xl border p-4 outline-none md:p-6',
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

              <div
                aria-hidden="true"
                className="flex flex-col gap-2 md:grid md:grid-cols-3 md:items-start md:gap-6">
                {rankLabel && (
                  <div className="bg-primary-700 absolute top-0 left-4.5 z-1 -translate-y-1/2 rounded-full px-3 py-1.25 text-sm leading-none font-bold whitespace-nowrap text-white">
                    {rankLabel}
                  </div>
                )}

                <div className="flex flex-col gap-1 pt-0.5">
                  <div className="text-base leading-tight font-bold">
                    {row.title}
                  </div>
                  <div className="text-primary-700 text-xl leading-none font-extrabold tabular-nums md:mt-0.5">
                    {row.share}
                  </div>
                </div>

                <div className="grid gap-3 md:col-span-2 md:max-w-120 md:gap-2.5">
                  <SourceBar
                    name={youLabel}
                    amount={row.value}
                    barClassName="bg-primary-700"
                    valueClassName="text-base font-bold"
                  />
                  <SourceBar
                    name={averageLabel}
                    amount={row.average}
                    barClassName="bg-primary-100 inset-ring inset-ring-primary-500"
                    valueClassName="text-primary-900 text-sm"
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
            className="gap-2 bg-white text-center text-sm/normal whitespace-normal"
            aria-controls={LIST_ID}
            onClick={handleClick}>
            {areAllRowsShown ? (
              <>
                <span>
                  {t(
                    'results.footprintSources.button.collapse',
                    'Masquer les autres postes'
                  )}
                </span>
                <DownArrow className="size-4 shrink-0 rotate-180 fill-current" />
              </>
            ) : (
              <>
                <span>
                  <span className="md:hidden">
                    {t(
                      'results.footprintSources.button.expandShort',
                      'Voir plus de postes'
                    )}
                  </span>
                  <span className="hidden md:inline">
                    {t(
                      'results.footprintSources.button.expand',
                      'Voir plus de postes composant mon empreinte carbone'
                    )}
                  </span>{' '}
                  <span className="font-medium opacity-75">
                    {t(
                      'results.footprintSources.button.counter',
                      '({{visible}}/{{total}})',
                      counter
                    )}
                  </span>
                </span>
                <DownArrow className="size-4 shrink-0 fill-current" />
              </>
            )}
          </Button>
        </div>
      )}
    </section>
  )
}

/**
 * On mobile, the name and the value share the first line and the bar spans
 * the second one; from `md`, the bar sits between them and is shortened so
 * that the value always fits after it.
 */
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
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2 gap-y-1 md:grid-cols-[--spacing(18)_minmax(0,1fr)] md:items-center md:gap-2.5">
      <div className="text-primary-900 text-sm leading-tight">{name}</div>
      <div className="contents md:flex md:items-center md:gap-2.5">
        <span
          className={cn(
            'col-span-2 row-start-2 block h-2.5 w-(--bar-width) min-w-3 shrink-0 rounded-xs md:h-3.5 md:w-[calc(var(--bar-width)*0.72)]',
            barClassName
          )}
          style={{ '--bar-width': `${amount.percent}%` } as CSSProperties}
        />
        <div
          className={cn(
            'col-start-2 row-start-1 leading-tight whitespace-nowrap tabular-nums',
            valueClassName
          )}>
          {amount.label}
        </div>
      </div>
    </div>
  )
}
