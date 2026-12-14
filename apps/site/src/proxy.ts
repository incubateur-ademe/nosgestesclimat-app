import { middlewareAuth } from '@/helpers/server/proxy/auth.middleware'
import { middlewareFeatureFlags } from '@/helpers/server/proxy/feature-flags.middleware'
import {
  middlewareIdentity,
  middlewarePosthogSession,
} from '@/helpers/server/proxy/identity.middleware'
import { middlewareMigrateLegacySessions } from '@/helpers/server/proxy/migrate-legacy-sessions.middleware'
import { middlewareRegion } from '@/helpers/server/proxy/region.middleware'
import {
  clearSessionHeader,
  setSessionHeaderFromCookie,
} from '@/helpers/server/proxy/session-header'
import { middlewareStripEmail } from '@/helpers/server/proxy/strip-email.middleware'
import i18nConfig from '@/i18nConfig'
import { i18nRouter } from 'next-i18n-router'
import { type NextRequest, NextResponse } from 'next/server'

export async function proxy(request: NextRequest): Promise<NextResponse> {
  // Identity is only ever derived from the session cookie: an incoming
  // `x-session` is a forgery. Cleared here, ahead of both paths that hand
  // request headers to the route handler, because the ones that stay anonymous
  // never overwrite it.
  clearSessionHeader(request)

  // In Turbopack dev, Next.js forwards server actions between internal workers
  // via a self-fetch to localhost:3000, targeting the action's worker page
  // (e.g. `/[locale]/simulateur/bilan`). That self-fetch goes through this
  // proxy. i18nRouter would rewrite its no-locale URL (prepending the default
  // locale), which changes the page seen by `selectWorkerForForwarding` and
  // makes it re-forward indefinitely → "failed to forward action response"
  // storm. Forward-fetches target a specific worker page on purpose and must
  // not be i18n-rewritten, so pass them through untouched.
  //
  // Being a re-entry, this hop runs no interceptor: re-derive the identity from
  // the cookie rather than trust the `x-session` it carries, which any client
  // can forge. Its headers are passed explicitly because `NextResponse.next()`
  // alone would leave the route handler with the incoming set, stripped header
  // included.
  if (request.headers.get('x-action-forwarded')) {
    await setSessionHeaderFromCookie(request)
    // The trace this hop opens needs the identity of the session just derived.
    middlewareIdentity(request)
    return NextResponse.next({ request: { headers: request.headers } })
  }

  // Stamped ahead of the interceptors so their own logs (the auth renewal
  // ones included) already carry the PostHog session id. No `x-session` exists
  // yet; the `middlewareIdentity` call below re-stamps the full identity.
  middlewarePosthogSession(request)

  // Phase 1 — Interceptors
  const email = middlewareStripEmail(request)
  if (email.redirect) return email.redirect

  const ff = middlewareFeatureFlags(request)
  if (ff.redirect) return ff.redirect

  const migrate = await middlewareMigrateLegacySessions(request)

  const auth = await middlewareAuth(request)
  if (auth.redirect) return auth.redirect

  // Reads the `x-session` header auth just set. Reads only: no redirect,
  // no cookies.
  middlewareIdentity(request)

  const region = await middlewareRegion(request)

  // Phase 2 — Routing
  const response = i18nRouter(request, i18nConfig)

  // Phase 3 — Apply cookies
  for (const cookie of [
    ...migrate.cookies,
    ...auth.cookies,
    ...region.cookies,
  ]) {
    response.cookies.set(cookie.name, cookie.value, cookie.options)
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - _static (CMS assets proxied to S3, cf. next.config.ts rewrites)
     * - storybook (Storybook statique des review apps)
     * - favicon.ico / favicon.png (favicon files)
     * - images (public images directory)
     * - manifest.webmanifest (PWA manifest)
     * - scripts (public scripts directory)
     * - demos (public demos directory)
     * - misc (public misc directory)
     * - videos (public videos directory)
     * - robots.txt (robots file)
     * - sitemap.xml (root sitemap file)
     * - .well-known (RFC 9116 security.txt)
     * - datashare (iframe datashare modal)
     * - app-crash (error page outside i18n, served by nginx on upstream outage)
     *
     * Restated in `observability/static-request.ts`; a computed matcher is
     * ignored, and the proxy then runs on every path:
     * https://github.com/vercel/next.js/issues/38461
     */
    {
      source:
        '/((?!_next/static|_next/image|_static|storybook|favicon.ico|favicon.png|images|manifest.webmanifest|scripts|demos|misc|videos|robots.txt|sitemap.xml|datashare|app-crash|\\.well-known).*)',
    },
  ],
}
