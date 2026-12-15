import MainHooks from '@/app/[locale]/_components/mainLayoutProviders/MainHooks'
import QueryClientProviderWrapper from '@/app/[locale]/_components/mainLayoutProviders/QueryClientProviderWrapper'
import ErrorBoundary from '@/components/error/ErrorBoundary'
import { GoogleTagIframe } from '@/components/googleTagManager/GoogleTagIframe'
import { GoogleTagScript } from '@/components/googleTagManager/GoogleTagScript'
import SkipToMainContentLink from '@/design-system/accessibility/SkipToMainContentLink'
import Banner from '@/design-system/cms/Banner'
import type { Locale } from '@/i18nConfig'
import UserProvider from '@/providers/user/UserProvider'
import type { SkipLinksDisplayed } from '@/types'
import type { UserSession } from '@nosgestesclimat/core/features/auth/types/user-session'
import type { PropsWithChildren } from 'react'
import { Suspense } from 'react'

type RootLayoutProps = PropsWithChildren & {
  locale: string
  userSession: UserSession
  skipLinksDisplayed?: SkipLinksDisplayed
}

export const ClientLayout = ({
  children,
  skipLinksDisplayed,
  locale,
  userSession,
}: RootLayoutProps) => (
  <ErrorBoundary>
    <QueryClientProviderWrapper>
      <UserProvider userSession={userSession}>
        <Suspense>
          <MainHooks />
        </Suspense>
        <SkipToMainContentLink skipLinksDisplayed={skipLinksDisplayed} />

        <Banner locale={locale as Locale} />
        {children}
        <GoogleTagScript />
        <GoogleTagIframe />
      </UserProvider>
    </QueryClientProviderWrapper>
  </ErrorBoundary>
)
