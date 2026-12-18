'use client'

import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import {
  ACTION_DRAWER_LINK_ATTRIBUTE,
  ACTION_DRAWER_SEARCH_PARAM,
} from './constants'

/**
 * Opens the action links of the page in the drawer instead of navigating.
 * The links keep their href: new tab clicks and crawlers still reach the page.
 *
 * We can't use next.js route interception and parallel routes due to the
 * A/B test. We should refactor after A/B test.
 */
export default function ActionDrawerLinkInterceptor() {
  const router = useRouter()
  const pathname = usePathname()
  const isEnabled = useFeatureFlag('ab-test-action-drawer') === 'modale'

  useEffect(() => {
    if (!isEnabled) return

    const handleClick = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const slug = (event.target as Element | null)
        ?.closest(`a[${ACTION_DRAWER_LINK_ATTRIBUTE}]`)
        ?.getAttribute(ACTION_DRAWER_LINK_ATTRIBUTE)

      if (!slug) return

      // Captured on the document, before next/link handles the navigation
      event.preventDefault()
      event.stopPropagation()

      const searchParams = new URLSearchParams(window.location.search)
      searchParams.set(ACTION_DRAWER_SEARCH_PARAM, slug)
      router.push(`${pathname}?${searchParams.toString()}`, { scroll: false })
    }

    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [isEnabled, router, pathname])

  return null
}
