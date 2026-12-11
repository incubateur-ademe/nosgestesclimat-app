'use client'

import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { Locale } from '@/i18nConfig'
import type { FootprintSourceEquivalence as Equivalence } from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { cn } from 'cn'
import type { ReactNode } from 'react'
import {
  getEquivalenceDisplay,
  type EquivalenceAmountDisplay,
} from './equivalenceDisplay'

interface Props {
  equivalence: Equivalence
  locale: Locale
}

/**
 * « 1 000 km en voiture thermique, seul (0,2 t) = 2 100 km en voiture
 * électrique = 32 allers-retours Paris–Marseille en TGV », a tile each, the
 * reference's footprint tagged on its tile's top edge. On mobile, the second
 * equivalent is left out.
 */
export default function FootprintSourceEquivalence({
  equivalence,
  locale,
}: Props) {
  const { t } = useClientTranslation()

  const {
    reference,
    equivalents: [first, second],
  } = getEquivalenceDisplay(equivalence, locale)

  return (
    <div className="flex items-stretch justify-between gap-1.5 pt-2.5">
      <Amount amount={reference}>
        <span className="bg-primary-700 absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.75 text-xs leading-tight font-bold whitespace-nowrap text-white">
          {t(
            'results.footprintSources.equivalence.footprint',
            '{{footprint}} CO₂e',
            { footprint: reference.footprint }
          )}
        </span>
      </Amount>
      <EqualSign />
      <Amount amount={first} />
      <EqualSign className="max-md:hidden" />
      <Amount amount={second} className="max-md:hidden" />
    </div>
  )
}

function Amount({
  amount: { pictogramUrl, amount, subLabel },
  className,
  children,
}: {
  amount: EquivalenceAmountDisplay
  className?: string
  children?: ReactNode
}) {
  return (
    <div
      className={cn(
        'bg-heroLightBackground relative flex min-w-0 flex-1 flex-col items-center justify-start gap-0.5 rounded-xl px-1.5 pt-4 pb-2.5 text-center',
        className
      )}>
      {/* A plain img: next/image doesn't optimise SVG anyway */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={pictogramUrl}
        alt=""
        width={48}
        height={48}
        loading="lazy"
        className="block size-12 shrink-0 object-contain"
      />
      <span className="text-sm/tight! font-bold">{amount}</span>
      {subLabel && (
        <span className="text-primary-900 text-xs/tight!">{subLabel}</span>
      )}
      {children}
    </div>
  )
}

function EqualSign({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'text-primary-700 self-center text-2xl leading-none font-bold',
        className
      )}>
      =
    </span>
  )
}
