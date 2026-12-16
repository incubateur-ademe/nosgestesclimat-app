'use client'

import {
  baseClassNames,
  getVariantClassNames,
} from '@/design-system/buttons/buttonStyles'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { cn } from 'cn'
import { ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export type FootprintSourceToggleTrigger = 'auto' | 'click'

interface Props {
  /**
   * The source's summary, inside the header button: phrasing content only. Its
   * elements are laid out on the button's grid, before the « Voir le détail »
   * pill: name and bars side by side on desktop, bars below on mobile.
   */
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
        className="group focus-visible:ring-primary-700 grid w-full scroll-mt-24 grid-cols-[minmax(0,1fr)_auto] items-start gap-4 rounded-lg text-left focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 md:grid-cols-[--spacing(47.5)_minmax(0,1fr)_auto] md:gap-6">
        <span className="contents">{summary}</span>

        <span
          aria-hidden="true"
          className={cn(
            baseClassNames,
            getVariantClassNames('filled', 'primary'),
            'group-hover:border-primary-800 group-hover:bg-primary-800 group-aria-expanded:border-primary-800 group-aria-expanded:bg-primary-800',
            'size-9 shrink-0 gap-2 text-sm motion-safe:transition-colors max-md:col-start-2 max-md:row-start-1 md:size-auto md:min-h-9 md:py-1.5 md:pr-2.5 md:pl-3.5'
          )}>
          <span className="hidden md:inline">
            {isOpen
              ? hideLabel
              : t('results.footprintSources.detail.show', 'Voir le détail')}
          </span>
          <span className="flex size-5 shrink-0 items-center justify-center">
            <ChevronDown
              strokeWidth={2.5}
              className="size-3.5 group-aria-expanded:rotate-180 motion-safe:transition-transform"
            />
          </span>
        </span>
      </button>

      {isOpen && (
        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          className="mt-6 max-md:-mx-2">
          {children}

          <div className="flex justify-center md:hidden">
            <button
              type="button"
              onClick={closeAndReturnToHeader}
              className="text-primary-700 focus-visible:ring-primary-700 flex items-center gap-2 rounded-full px-3 pt-3 text-sm font-bold underline underline-offset-3 focus:outline-hidden focus-visible:ring-2">
              {hideLabel}
              <ChevronDown
                aria-hidden="true"
                strokeWidth={2.5}
                className="size-3.5 shrink-0 rotate-180"
              />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
