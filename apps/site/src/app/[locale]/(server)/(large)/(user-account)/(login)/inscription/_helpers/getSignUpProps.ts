import { SHOW_WELCOME_BANNER_QUERY_PARAM } from '@/constants/urls/params'
import { ACTIONS_MY_PLAN_PATH, MON_ESPACE_PATH } from '@/constants/urls/paths'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import type { AuthOrigin } from '@/types/authentication'
import type { Intent } from '@nosgestesclimat/core/features/auth/schemas/auth.schema'
import { match } from 'ts-pattern'
import type { AuthorizedFromSearchParamsValues } from '../../_constants/search-params'

interface SignupProps {
  labels: {
    title: string
    buttonLabel: string
  }
  redirectPathname: string
  /** Entry point, defaulted when the URL carries no `from` parameter. */
  from: AuthOrigin
  intent: Intent
}

export async function getSignupProps(
  from?: AuthorizedFromSearchParamsValues
): Promise<SignupProps> {
  const { t } = await getServerTranslation()

  // The URL names the action (build-action-plan); the tracked origin names
  // the entry point (action-plan).
  return match<AuthorizedFromSearchParamsValues | undefined, SignupProps>(from)
    .with('build-action-plan', () => ({
      labels: {
        title: t(
          'login.actionPlan.signUp.title',
          'Créez votre espace pour accéder à votre plan d’action'
        ),
        buttonLabel: t(
          'login.actionPlan.signUp.buttonLabel',
          'M’inscrire et voir mon plan d’action'
        ),
      },
      redirectPathname: ACTIONS_MY_PLAN_PATH,
      from: 'action-plan',
      intent: 'save-action-plan',
    }))
    .otherwise(() => ({
      labels: {
        title: t(
          'login.default.title',
          'Accédez à votre espace Nos Gestes Climat'
        ),
        buttonLabel: t('signUp.button.label', "M'inscrire"),
      },
      redirectPathname: `${MON_ESPACE_PATH}?${SHOW_WELCOME_BANNER_QUERY_PARAM}=true`,
      from: (from ?? 'direct') as AuthOrigin,
      intent: 'create-account',
    }))
}
