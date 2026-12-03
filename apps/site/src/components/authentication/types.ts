import type { AuthenticationMode } from '@/types/authentication'
import type { PosthogEvent } from '@/utils/analytics/trackEvent'
import type { Result } from '@nosgestesclimat/core/lib/result'
import type { CodeError, EmailError } from './errors'

export type { CodeError, EmailError }

export interface PendingVerification {
  expirationDate: Date
  email: string
}

export type AuthPhase =
  | { phase: 'idle'; emailError: EmailError | null }
  | { phase: 'email_sending'; email: string }
  | {
      phase: 'code_sent'
      email: string
      pending: PendingVerification
      cooldownUntil: number
      isResending: boolean
      codeError: CodeError | null
      resendError: EmailError | null
    }
  | {
      phase: 'verifying_code'
      email: string
      code: string
      pending: PendingVerification
      cooldownUntil: number
    }
  | {
      phase: 'authenticated'
      email: string
      userId: string
      /**
       * Set by the login flow only: tells a first account creation from a
       * return visit. Other verification flows (email change) omit it.
       */
      mode?: AuthenticationMode
    }

export type AuthEvent =
  | { type: 'SUBMIT_EMAIL'; email: string }
  | {
      type: 'EMAIL_SENT'
      pending: PendingVerification
      cooldownUntil: number
    }
  | { type: 'EMAIL_ERROR'; reason: EmailError; cooldownUntil?: number }
  | { type: 'SUBMIT_CODE'; code: string }
  | { type: 'CODE_VALID'; userId: string; mode?: AuthenticationMode }
  | { type: 'CODE_INVALID'; reason: CodeError }
  | { type: 'RESEND_CODE' }
  | {
      type: 'CODE_RESENT'
      pending: PendingVerification
      cooldownUntil: number
    }
  | {
      type: 'CODE_RESEND_ERROR'
      reason: EmailError
    }
  | { type: 'GO_BACK' }
  | { type: 'RESET' }
  | { type: 'CLEAR_CODE_ERROR' }
  | { type: 'HYDRATE'; phase: AuthPhase }

export interface AuthenticatedUser {
  email: string
  userId: string
}

export type OnAuthComplete = (user: AuthenticatedUser) => void | Promise<void>

export type RedirectResolver = () => string | void | Promise<string | void>

export type RedirectTarget = string | RedirectResolver

export type Tracker = PosthogEvent

export type VerifyStrategy = (
  email: string,
  code: string
) => Promise<Result<{ userId: string; mode?: AuthenticationMode }, CodeError>>
