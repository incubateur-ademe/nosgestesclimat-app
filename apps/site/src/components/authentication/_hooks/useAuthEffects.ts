'use client'

import { useEffect, type Dispatch } from 'react'

import { useCookieManagement } from '@/components/cookies/useCookieManagement'
import { EMAIL_PENDING_AUTHENTICATION_KEY } from '@/constants/authentication/sessionStorage'
import { captureAuthCompletion } from '@/constants/tracking/trackers'
import { reconcileUserOnAuth } from '@/helpers/user/reconcileOnAuth'
import _logger from '@/logger/logger.browser'
import type { AuthOrigin } from '@/types/authentication'
import { trackEvent } from '@/utils/analytics/trackEvent'
import { safeSessionStorage } from '@/utils/browser/safeSessionStorage'
import type { Intent } from '@nosgestesclimat/core/features/auth/schemas/auth.schema'
import { toError } from '@nosgestesclimat/core/lib/to-error'
import { useRouter } from 'next/navigation'

import { UnknownCodeError } from '../errors'
import type {
  AuthEvent,
  AuthPhase,
  OnAuthComplete,
  RedirectTarget,
  Tracker,
  VerifyStrategy,
} from '../types'

const logger = _logger.child({ scope: 'site.interaction.auth' })

function useVerifyEffect(
  state: AuthPhase,
  dispatch: Dispatch<AuthEvent>,
  verify: VerifyStrategy
) {
  const verificationEmail =
    state.phase === 'verifying_code' ? state.pending.email : null
  const verificationCode = state.phase === 'verifying_code' ? state.code : null

  useEffect(() => {
    if (!verificationEmail || !verificationCode) return

    let cancelled = false

    void verify(verificationEmail, verificationCode)
      .then((result) => {
        if (cancelled) return
        if (result.success) {
          dispatch({
            type: 'CODE_VALID',
            userId: result.data.userId,
            mode: result.data.mode,
          })
        } else {
          dispatch({ type: 'CODE_INVALID', reason: result.error })
        }
      })
      .catch((error) => {
        logger.error(toError(error))
        dispatch({ type: 'CODE_INVALID', reason: new UnknownCodeError() })
      })

    return () => {
      cancelled = true
    }
  }, [verificationEmail, verificationCode, verify, dispatch])
}

function useCompletionEffect(
  state: AuthPhase,
  options: {
    onComplete?: OnAuthComplete
    redirectTo?: RedirectTarget
    tracker?: Tracker
    from?: AuthOrigin
    intent?: Intent
  }
) {
  const router = useRouter()
  const { cookieState } = useCookieManagement()
  const authenticatedUserId =
    state.phase === 'authenticated' ? state.userId : null
  const authenticatedEmail =
    state.phase === 'authenticated' ? state.email : null
  const authenticatedMode = state.phase === 'authenticated' ? state.mode : null

  useEffect(() => {
    if (!authenticatedUserId || !authenticatedEmail) return
    void (async () => {
      try {
        safeSessionStorage.removeItem(EMAIL_PENDING_AUTHENTICATION_KEY)

        if (options.tracker) {
          trackEvent(options.tracker)
        }

        // Email change verifications reuse this hook without a mode.
        if (authenticatedMode) {
          trackEvent(
            captureAuthCompletion({
              mode: authenticatedMode,
              from: options.from,
              intent: options.intent,
            })
          )
        }

        await reconcileUserOnAuth({
          userId: authenticatedUserId,
          cookieState,
        })
        await options.onComplete?.({
          email: authenticatedEmail,
          userId: authenticatedUserId,
        })

        const destination =
          typeof options.redirectTo === 'function'
            ? await options.redirectTo()
            : options.redirectTo

        if (destination) {
          router.push(destination)
          router.refresh()
        }
      } catch (error) {
        logger.error(toError(error))
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    authenticatedUserId,
    authenticatedEmail,
    authenticatedMode,
    options.tracker,
    options.from,
    options.intent,
    cookieState,
    options.onComplete,
    options.redirectTo,
    router,
  ])
}

interface UseAuthEffectsOptions {
  state: AuthPhase
  dispatch: Dispatch<AuthEvent>
  verify: VerifyStrategy
  onComplete?: OnAuthComplete
  redirectTo?: RedirectTarget
  tracker?: Tracker
  from?: AuthOrigin
  intent?: Intent
}

export function useAuthEffects({
  state,
  dispatch,
  verify,
  onComplete,
  redirectTo,
  tracker,
  from,
  intent,
}: UseAuthEffectsOptions) {
  useVerifyEffect(state, dispatch, verify)
  useCompletionEffect(state, { onComplete, redirectTo, tracker, from, intent })
}
