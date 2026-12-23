'use client'

import DownArrow from '@/components/icons/DownArrow'
import {
  captureClickFootprintSourcesCollapseButton,
  captureClickFootprintSourcesExpandButton,
  captureFootprintSourceOpened,
} from '@/constants/tracking/trackers'
import Button from '@/design-system/buttons/Button'
import Title from '@/design-system/layout/Title'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import type { Locale } from '@/i18nConfig'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type { ActionTrackingContext } from '@/utils/analytics/trackUniqueEvent'
import type { FootprintSources } from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { cn } from 'cn'
import { useRef, useState, type CSSProperties } from 'react'
import FootprintSourceAccordionItem, {
  type FootprintSourceToggleTrigger,
} from './FootprintSourceAccordionItem'
import FootprintSourceDetail, {
  type ActionCards,
} from './FootprintSourceDetail'
import {
  footprintShareOf,
  getFootprintSourceRows,
  type FootprintSourceAmount,
} from './footprintSources'

const DEFAULT_VISIBLE_COUNT = 3
const AB_TEST_VISIBLE_COUNT = 5
const VISIBLE_COUNT_STEP = 5

const SECTION_TITLE_ID = 'footprint-sources-title'
const LIST_ID = 'footprint-sources-list'

interface Props {
  footprintSources: FootprintSources
  /** Each shown action's card, rendered on the server, by action id */
  actionCards: ActionCards
  locale: Locale
  trackingContext: ActionTrackingContext
}

export default function FootprintSourcesSection({
  footprintSources,
  actionCards,
  locale,
  trackingContext,
}: Props) {
  const { t } = useClientTranslation()

  const defaultVisibleCount =
    useFeatureFlag('ab-test-nombre-postes') === '5-postes'
      ? AB_TEST_VISIBLE_COUNT
      : DEFAULT_VISIBLE_COUNT
  const [expandedCount, setExpandedCount] = useState<number>()
  const visibleCount = expandedCount ?? defaultVisibleCount

  const rows = getFootprintSourceRows({
    footprintSources,
    locale,
    t,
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
  const sameForEveryoneLabel = t(
    'results.footprintSources.sameForEveryone',
    'Identique pour tous les citoyens'
  )

  const trackOpening = (
    index: number,
    isOpen: boolean,
    trigger: FootprintSourceToggleTrigger
  ) => {
    if (!isOpen) return

    const { source, value } = footprintSources.sources[index]
    const share = footprintShareOf(value, footprintSources.total)
    trackEvent(
      captureFootprintSourceOpened({
        footprintSource: source.trackingId,
        rank: index + 1,
        footprintSharePercent: Math.round(share * 1000) / 10,
        differenceFromAverageKg: Math.round(value - source.average),
        trigger,
      })
    )
  }

  const totalCount = footprintSources.sources.length
  const shownCount = rows.length
  const areAllRowsShown = shownCount === totalCount
  const counter = { visible: shownCount, total: totalCount }

  const handleClick = () => {
    if (areAllRowsShown) {
      trackEvent(captureClickFootprintSourcesCollapseButton)
      setExpandedCount(undefined)
      document.getElementById(SECTION_TITLE_ID)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
        block: 'start',
      })
      return
    }

    trackEvent(captureClickFootprintSourcesExpandButton)
    setExpandedCount(shownCount + VISIBLE_COUNT_STEP)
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
          const { note, isSameForEveryone } = row
          // The badge ranks the sources the participant acts on: one that is
          // the same for everyone is skipped
          const rankLabel = isSameForEveryone
            ? undefined
            : (rankLabels[
                rows.slice(0, index).filter((r) => !r.isSameForEveryone).length
              ] as string | undefined)
          const spokenTitle = note
            ? `${row.title} (${note.toLocaleLowerCase(locale)})`
            : row.title

          return (
            <li
              key={row.id}
              data-testid={`footprint-source-row-${index + 1}`}
              ref={(element) => {
                rowRefs.current[index] = element
              }}
              tabIndex={-1}
              className={cn(
                'relative rounded-xl border-2 p-4 outline-none motion-safe:transition-colors md:p-6',
                isSameForEveryone
                  ? 'border-slate-200 bg-slate-100'
                  : 'border-primary-100 bg-heroLightBackground not-has-[[aria-expanded=true]]:hover:border-primary-200 has-[[aria-expanded=true]]:border-primary-700',
                'focus-visible:ring-primary-700 focus-visible:ring-2',
                rankLabel && 'pt-6'
              )}>
              <FootprintSourceAccordionItem
                defaultOpen={index === 0}
                onToggle={(isOpen, trigger) =>
                  trackOpening(index, isOpen, trigger)
                }
                summary={
                  <>
                    <span className="sr-only">
                      {rankLabel && `${rankLabel}. `}
                      {isSameForEveryone
                        ? t(
                            'results.footprintSources.row.sameForEveryoneLabel',
                            '{{title}} : {{share}} de votre empreinte. Moyenne : {{value}}, identique pour tous les citoyens.',
                            {
                              title: spokenTitle,
                              share: row.share,
                              value: row.value.label,
                            }
                          )
                        : t(
                            'results.footprintSources.row.label',
                            '{{title}} : {{share}} de votre empreinte. Vous : {{value}}. Moyenne : {{average}}.',
                            {
                              title: spokenTitle,
                              share: row.share,
                              value: row.value.label,
                              average: row.average.label,
                            }
                          )}
                    </span>

                    <span aria-hidden="true" className="contents">
                      {rankLabel && (
                        <span className="bg-primary-700 absolute top-0 left-4.5 z-1 -translate-y-1/2 rounded-full px-3 py-1 text-sm leading-4! font-bold whitespace-nowrap text-white">
                          {rankLabel}
                        </span>
                      )}

                      <span className="flex flex-col gap-1 pt-0.5">
                        <span className="text-base leading-tight font-bold">
                          {row.title}
                        </span>
                        {note && (
                          <span className="text-primary-900 text-sm leading-tight font-medium">
                            {note}
                          </span>
                        )}
                        <span className="text-primary-700 text-xl leading-none! font-extrabold tabular-nums md:mt-0.5 md:text-2xl">
                          {row.share}
                        </span>
                      </span>

                      <span className="grid gap-2 max-md:col-span-2 md:max-w-120 md:gap-2.5">
                        <SourceBar
                          name={isSameForEveryone ? averageLabel : youLabel}
                          amount={row.value}
                          barClassName={
                            isSameForEveryone
                              ? 'bg-slate-300'
                              : 'bg-primary-700'
                          }
                          valueClassName="text-base font-bold"
                        />
                        {isSameForEveryone ? (
                          <span className="grid grid-cols-[--spacing(16)_minmax(0,1fr)] gap-2 md:grid-cols-[--spacing(18)_minmax(0,1fr)] md:gap-2.5">
                            <span className="text-primary-950 col-span-2 w-fit rounded-full bg-slate-200 px-2.5 py-0.75 text-xs font-bold md:col-span-1 md:col-start-2 md:whitespace-nowrap">
                              {sameForEveryoneLabel}
                            </span>
                          </span>
                        ) : (
                          <SourceBar
                            name={averageLabel}
                            amount={row.average}
                            barClassName="bg-primary-100 inset-ring inset-ring-primary-500"
                            valueClassName="text-primary-900 text-sm"
                          />
                        )}
                      </span>
                    </span>
                  </>
                }>
                <FootprintSourceDetail
                  entry={footprintSources.sources[index]}
                  locale={locale}
                  actionCards={actionCards}
                  trackingContext={trackingContext}
                />
              </FootprintSourceAccordionItem>
            </li>
          )
        })}
      </ul>

      {totalCount > defaultVisibleCount && (
        <div className="mt-6 flex justify-center">
          <Button
            variant="outlined"
            size="md"
            className="gap-2"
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
 * The name sits in its own column and the bar between it and the value. The
 * bar is shortened so that the value always fits after it, more on mobile.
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
    <span className="grid grid-cols-[--spacing(16)_minmax(0,1fr)] items-center gap-2 md:grid-cols-[--spacing(18)_minmax(0,1fr)] md:gap-2.5">
      <span className="text-primary-900 text-sm leading-none">{name}</span>
      <span className="flex min-w-0 items-center gap-2 md:gap-2.5">
        <span
          className={cn(
            'block h-2.5 w-[calc(var(--bar-width)*0.5)] min-w-3 shrink-0 rounded-xs md:h-3.5 md:w-[calc(var(--bar-width)*0.72)]',
            barClassName
          )}
          style={{ '--bar-width': `${amount.percent}%` } as CSSProperties}
        />
        <span
          className={cn(
            'leading-tight whitespace-nowrap tabular-nums',
            valueClassName
          )}>
          {amount.label}
        </span>
      </span>
    </span>
  )
}
