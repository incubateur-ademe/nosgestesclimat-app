'use client'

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
 * électrique = 32 allers-retours Paris–Marseille en TGV ». On mobile, the
 * second equivalent is left out.
 */
export default function FootprintSourceEquivalence({
  equivalence,
  locale,
}: Props) {
  const {
    reference,
    equivalents: [first, second],
  } = getEquivalenceDisplay(equivalence, locale)

  return (
    <div className="flex items-start justify-between gap-2 rounded-xl bg-white p-4">
      <Amount amount={reference}>
        <span className="bg-primary-100 text-primary-900 mt-1 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap">
          {reference.footprint}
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
        'flex min-w-0 flex-1 flex-col items-center gap-1 text-center',
        className
      )}>
      {/* A plain img: next/image doesn't optimise SVG anyway */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pictogramUrl} alt="" width={48} height={48} loading="lazy" />
      <span className="text-sm leading-tight font-bold">{amount}</span>
      {subLabel && (
        <span className="text-default text-xs leading-tight">{subLabel}</span>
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
