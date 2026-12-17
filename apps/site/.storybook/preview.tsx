import type { Preview } from '@storybook/nextjs'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import i18next from 'i18next'
import { initialize, mswLoader } from 'msw-storybook-addon'
import { useState, type PropsWithChildren } from 'react'
import '../src/design-system/marianne.css'
import '../src/locales/initClient'
import '../src/styles/globals.css'

// Relative URL: resolves to /mockServiceWorker.js at the root (GitHub Pages)
// and to /storybook/mockServiceWorker.js on review apps.
initialize({
  serviceWorker: {
    url: './mockServiceWorker.js',
  },
})

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  loaders: [mswLoader],
  decorators: [
    (Story, context) => {
      const locale = context.args.locale ?? 'fr'

      // Sync the NEXT_LOCALE cookie so useCurrentLocale() picks up the right locale
      document.cookie = `NEXT_LOCALE=${locale}; path=/`

      // Sync the i18next language so useTranslation / TransClient re-renders
      if (i18next.language !== locale) {
        i18next.changeLanguage(locale)
      }

      return Story()
    },
    (Story) => (
      <QueryClientProviderWrapper>
        <div className="font-sans">
          <Story />
        </div>
      </QueryClientProviderWrapper>
    ),
  ],
}

export default preview

function QueryClientProviderWrapper({ children }: PropsWithChildren) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}
