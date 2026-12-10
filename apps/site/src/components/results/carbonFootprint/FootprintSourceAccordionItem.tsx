'use client'

import ChevronRight from '@/components/icons/ChevronRight'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { cn } from 'cn'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export type FootprintSourceToggleTrigger = 'auto' | 'click'

interface Props {
  /** The source's summary, inside the header button: phrasing content only */
  summary: ReactNode
  /** The panel's content, mounted only while open */
  children: ReactNode
  defaultOpen?: boolean
  /** Called once with `auto` on mount when open by default, then on each click */
  onToggle?: (isOpen: boolean, trigger: FootprintSourceToggleTrigger) => void
}

/**
 * The design-system `AccordionItem` pattern (header button controlling a
 * region panel rendered only when open), laid out for a footprint source.
 */
export default function FootprintSourceAccordionItem({
  summary,
  children,
  defaultOpen = false,
  onToggle,
}: Props) {
  const { t } = useClientTranslation()

  const [isOpen, setIsOpen] = useState(defaultOpen)

  const buttonId = useId()
  const panelId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)

  // A ref, so that a remount in strict mode does not report it twice
  const hasReportedDefaultOpen = useRef(false)

  useEffect(() => {
    if (!defaultOpen || hasReportedDefaultOpen.current) return
    hasReportedDefaultOpen.current = true
    onToggle?.(true, 'auto')
  }, [defaultOpen, onToggle])

  const toggle = (nextIsOpen: boolean) => {
    setIsOpen(nextIsOpen)
    onToggle?.(nextIsOpen, 'click')
  }

  const closeAndReturnToHeader = () => {
    toggle(false)
    buttonRef.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'start',
    })
    buttonRef.current?.focus({ preventScroll: true })
  }

  const hideLabel = t('results.footprintSources.detail.hide', 'Masquer')

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        id={buttonId}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => toggle(!isOpen)}
        className="focus-visible:ring-primary-700 flex w-full scroll-mt-24 items-start gap-2 rounded-lg text-left focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 md:gap-6">
        <span className="block min-w-0 flex-1">{summary}</span>

        <span
          aria-hidden="true"
          className="text-primary-700 border-primary-200 flex shrink-0 items-center gap-2 rounded-full bg-white p-2 text-sm leading-none font-bold whitespace-nowrap md:border md:px-3">
          <span className="hidden md:inline">
            {isOpen
              ? hideLabel
              : t('results.footprintSources.detail.show', 'Voir le détail')}
          </span>
          <ChevronRight
            className={cn(
              'stroke-primary-700 h-3 w-3 shrink-0',
              isOpen ? '-rotate-90' : 'rotate-90'
            )}
          />
        </span>
      </button>

      {isOpen && (
        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          className="mt-6">
          {children}

          <div className="mt-6 flex justify-center md:hidden">
            <button
              type="button"
              onClick={closeAndReturnToHeader}
              className="text-primary-700 focus-visible:ring-primary-700 flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold focus:outline-hidden focus-visible:ring-2">
              {hideLabel}
              <ChevronRight className="stroke-primary-700 h-3 w-3 shrink-0 -rotate-90" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
