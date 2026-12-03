'use client'

import { createContext, useContext, type ReactNode } from 'react'

import type { AuthOrigin, AuthenticationMode } from '@/types/authentication'
import type { Intent } from '@nosgestesclimat/core/features/auth/schemas/auth.schema'

import { useAuthActions } from './_hooks/useAuthActions'
import { useAuthCodeCreation } from './_hooks/useAuthCodeCreation'
import { useAuthEffects } from './_hooks/useAuthEffects'
import { usePersistentAuthPhase } from './_hooks/usePersistentAuthPhase'
import type {
  AuthPhase,
  OnAuthComplete,
  RedirectTarget,
  Tracker,
  VerifyStrategy,
} from './types'

export interface AuthContextValue {
  state: AuthPhase
  sendEmail: (email: string) => Promise<void>
  submitCode: (code: string) => void
  resendCode: (email: string) => Promise<void>
  goBack: () => void
  reset: () => void
  clearCodeError: () => void
  isCreatingCode: boolean
  mode?: AuthenticationMode
  /** Where the user entered the auth flow. */
  from?: AuthOrigin
  /** Why the user logs in. */
  intent?: Intent
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within <AuthProvider>')
  }
  return ctx
}

interface AuthProviderProps {
  children: ReactNode
  verify: VerifyStrategy
  mode?: AuthenticationMode
  from?: AuthOrigin
  intent?: Intent
  redirectTo?: RedirectTarget
  onComplete?: OnAuthComplete
  tracker?: Tracker
}

export function AuthProvider({
  children,
  verify,
  mode,
  from,
  intent,
  redirectTo,
  onComplete,
  tracker,
}: AuthProviderProps) {
  const [state, dispatch] = usePersistentAuthPhase()

  const { sendEmail, resendCode, isCreatingCode } = useAuthCodeCreation({
    dispatch,
  })

  useAuthEffects({
    state,
    dispatch,
    verify,
    onComplete,
    redirectTo,
    tracker,
    from,
    intent,
  })

  const { submitCode, goBack, reset, clearCodeError } = useAuthActions(dispatch)

  return (
    <AuthContext.Provider
      value={{
        state,
        sendEmail,
        submitCode,
        resendCode,
        goBack,
        reset,
        clearCodeError,
        isCreatingCode,
        mode,
        from,
        intent,
      }}>
      {children}
    </AuthContext.Provider>
  )
}
