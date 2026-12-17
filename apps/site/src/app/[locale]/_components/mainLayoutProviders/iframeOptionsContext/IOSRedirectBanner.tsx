'use client'

import Trans from '@/components/translation/trans/TransClient'
import ButtonLink from '@/design-system/buttons/ButtonLink'
import { buildStandaloneUrl } from '@/helpers/iframe/iframeUrl'
import { isIOSVersionBeforeOrEqual18 } from '@/helpers/iframe/ios'
import { useIsClient } from '@/hooks/useIsClient'
import { usePathname, useSearchParams } from 'next/navigation'

interface Props {
  isIframe: boolean
}

export default function IOSRedirectBanner({ isIframe }: Props) {
  const isClient = useIsClient()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  if (!isClient) return null

  const shouldDisplay =
    isIframe &&
    isIOSVersionBeforeOrEqual18(navigator.userAgent, navigator.maxTouchPoints)

  if (!shouldDisplay) return null

  const queryString = searchParams.toString()
  const href = buildStandaloneUrl(
    `${window.location.origin}${pathname}${queryString ? `?${queryString}` : ''}${window.location.hash}`
  )

  return (
    <div
      className="flex justify-center px-4 py-3"
      data-testid="iframe-ios-redirect-banner">
      <ButtonLink
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="iframe-ios-redirect-link">
        <Trans i18nKey="iframe.ios.openInBrowser">
          Ouvrir Nos Gestes Climat dans le navigateur
        </Trans>
      </ButtonLink>
    </div>
  )
}
