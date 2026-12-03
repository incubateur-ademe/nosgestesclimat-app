'use client'

import Button from '@/design-system/buttons/Button'
import type { AuthOrigin, AuthenticationMode } from '@/types/authentication'
import type { Intent } from '@nosgestesclimat/core/features/auth/schemas/auth.schema'
import { cn } from 'cn'
import { type ReactNode, useCallback } from 'react'
import type { ButtonColor } from '../../design-system/buttons/Button'
import Trans from '../translation/trans/TransClient'
import { useLogin } from './_hooks/useLogin'
import SendVerificationCodeForm from './authenticateUserForm/SendVerificationCodeForm'
import VerifyCodeForm from './authenticateUserForm/VerifyCodeForm'
import { AuthProvider, useAuth } from './AuthProvider'
import type { OnAuthComplete, RedirectTarget, Tracker } from './types'

interface Props {
  buttonLabel?: string | ReactNode
  buttonColor?: ButtonColor
  inputLabel?: ReactNode | string
  mode?: AuthenticationMode
  /** Path to navigate to once authenticated, or a Server Action resolving it. */
  redirectTo?: RedirectTarget
  additionnalButton?: ReactNode
  /** Side effects run once authenticated. Navigation belongs to `redirectTo`. */
  onComplete?: OnAuthComplete
  required?: boolean
  tracker?: Tracker
  isVerticalLayout?: boolean
  verificationClassName?: string
  verificationButtonLabel?: string | ReactNode
  /** Why the user logs in: decides which post-login email is sent. */
  intent: Intent
  /** Where the user entered the auth flow. */
  from: AuthOrigin
}

export default function AuthenticateUserForm({
  buttonLabel,
  buttonColor = 'primary',
  additionnalButton,
  inputLabel,
  redirectTo,
  mode,
  onComplete,
  required = true,
  tracker,
  isVerticalLayout = true,
  verificationClassName,
  verificationButtonLabel,
  intent,
  from,
}: Props) {
  const { mutateAsync } = useLogin()

  const verify = useCallback(
    (email: string, code: string) => mutateAsync({ email, code, intent }),
    [mutateAsync, intent]
  )

  return (
    <AuthProvider
      verify={verify}
      mode={mode}
      from={from}
      intent={intent}
      redirectTo={redirectTo}
      onComplete={onComplete}
      tracker={tracker}>
      <AuthenticateUserFormContent
        buttonLabel={buttonLabel}
        buttonColor={buttonColor}
        additionnalButton={additionnalButton}
        inputLabel={inputLabel}
        required={required}
        isVerticalLayout={isVerticalLayout}
        verificationClassName={verificationClassName}
        verificationButtonLabel={verificationButtonLabel}
      />
    </AuthProvider>
  )
}

function AuthenticateUserFormContent({
  buttonLabel,
  buttonColor,
  additionnalButton,
  inputLabel,
  required,
  isVerticalLayout,
  verificationClassName,
  verificationButtonLabel,
}: {
  buttonLabel?: string | ReactNode
  buttonColor?: ButtonColor
  additionnalButton?: ReactNode
  inputLabel?: ReactNode | string
  required?: boolean
  isVerticalLayout?: boolean
  verificationClassName?: string
  verificationButtonLabel?: string | ReactNode
}) {
  const { state, goBack } = useAuth()

  switch (state.phase) {
    case 'idle':
    case 'email_sending':
      return (
        <SendVerificationCodeForm
          buttonLabel={buttonLabel}
          additionnalButton={additionnalButton}
          buttonColor={buttonColor}
          inputLabel={inputLabel}
          required={required}
          isVerticalLayout={isVerticalLayout}
        />
      )
    case 'code_sent':
    case 'verifying_code':
    case 'authenticated':
      return (
        <div
          className={cn(
            'dark:bg-primary-700 mb-8 rounded-xl bg-[#F4F5FB] p-4 md:p-8 dark:text-white',
            verificationClassName
          )}>
          <VerifyCodeForm verificationButtonLabel={verificationButtonLabel} />

          {state.phase !== 'authenticated' && (
            <Button
              onClick={goBack}
              variant="link"
              className="dark:text-primary-50 dark:hover:text-primary-100 mt-2 -ml-2 flex items-center font-normal">
              <Trans i18nKey="signIn.verificationForm.notReceived.backButton">
                Retour à la connexion
              </Trans>
            </Button>
          )}
        </div>
      )
    default:
      return null
  }
}
