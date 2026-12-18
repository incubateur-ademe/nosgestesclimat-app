import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import IOSRedirectBanner from './IOSRedirectBanner'

const IPHONE_IOS_17_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
const IPHONE_IOS_18_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const IPHONE_IOS_19_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'

const setUserAgent = (userAgent: string, maxTouchPoints = 5) => {
  Object.defineProperty(window.navigator, 'userAgent', {
    value: userAgent,
    configurable: true,
  })
  Object.defineProperty(window.navigator, 'maxTouchPoints', {
    value: maxTouchPoints,
    configurable: true,
  })
}

vi.mock('next/navigation', () => ({
  usePathname: () => '/fr/simulateur/bilan',
  useSearchParams: () =>
    new URLSearchParams(
      'iframe=true&integratorUrl=https%3A%2F%2Fexample.org&shareData=true&onlySimulation=true&region=CH'
    ),
}))

vi.mock('@/components/translation/trans/TransClient', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('IOSRedirectBanner', () => {
  it('renders nothing outside an iframe', () => {
    setUserAgent(IPHONE_IOS_17_UA)

    render(<IOSRedirectBanner isIframe={false} />)

    expect(
      screen.queryByTestId('iframe-ios-redirect-banner')
    ).not.toBeInTheDocument()
  })

  it('renders nothing on iOS 19', () => {
    setUserAgent(IPHONE_IOS_19_UA)

    render(<IOSRedirectBanner isIframe />)

    expect(
      screen.queryByTestId('iframe-ios-redirect-banner')
    ).not.toBeInTheDocument()
  })

  it('renders on iOS 18', () => {
    setUserAgent(IPHONE_IOS_18_UA)

    render(<IOSRedirectBanner isIframe />)

    expect(screen.getByTestId('iframe-ios-redirect-banner')).toBeInTheDocument()
  })

  it('renders a centered link opening the standalone page in iOS 17 in an iframe', () => {
    setUserAgent(IPHONE_IOS_17_UA)

    render(<IOSRedirectBanner isIframe />)

    expect(screen.getByTestId('iframe-ios-redirect-banner')).toBeInTheDocument()

    const link = screen.getByTestId('iframe-ios-redirect-link')

    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')

    const href = new URL(link.getAttribute('href') ?? '')

    expect(href.pathname).toBe('/fr/simulateur/bilan')
    expect(href.searchParams.get('region')).toBe('CH')
    expect(href.searchParams.has('iframe')).toBe(false)
    expect(href.searchParams.has('integratorUrl')).toBe(false)
    expect(href.searchParams.has('shareData')).toBe(false)
    expect(href.searchParams.has('onlySimulation')).toBe(false)
  })
})
