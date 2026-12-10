'use client'

import Markdown from '@/design-system/utils/Markdown'
import { cn } from 'cn'
import type { ComponentProps } from 'react'

interface Props {
  children: string
}

/** A footprint source's markdown content, where a list item's leading emoji is its bullet */
export default function FootprintSourceMarkdown({ children }: Props) {
  return (
    <Markdown omitMarginTopOnFirstElement components={{ li: EmojiBulletItem }}>
      {children}
    </Markdown>
  )
}

// An emoji, with its variation selector or joined emoji, then its spacing
const LEADING_EMOJI =
  /^(\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)\s*/u

function EmojiBulletItem({
  children,
  className,
  ...props
}: ComponentProps<'li'>) {
  const [first, ...rest] = Array.isArray(children) ? children : [children]
  const match = typeof first === 'string' ? LEADING_EMOJI.exec(first) : null

  if (!match || typeof first !== 'string') {
    return (
      <li className={className} {...props}>
        {children}
      </li>
    )
  }

  return (
    <li className={cn(className, 'relative list-none')} {...props}>
      <span aria-hidden="true" className="absolute -left-6">
        {match[1]}
      </span>
      {first.slice(match[0].length)}
      {rest}
    </li>
  )
}
