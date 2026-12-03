import { ACTIONS_MY_PLAN_PATH, MON_ESPACE_PATH } from '@/constants/urls/paths'
import { getServerTranslation } from '@/helpers/getServerTranslation'
import type { AuthOrigin } from '@/types/authentication'
import type { Intent } from '@nosgestesclimat/core/features/auth/schemas/auth.schema'
import { match } from 'ts-pattern'
import type { AuthorizedFromSearchParamsValues } from '../../_constants/search-params'

export async function getLoginProps(
  from?: AuthorizedFromSearchParamsValues
): Promise<{
  labels: {
    title: string
    buttonLabel: string
  }
  redirectPathname: string
  /** Entry point, defaulted when the URL carries no `from` parameter. */
  from: AuthOrigin
  intent: Intent
}> {
  const { t } = await getServerTranslation()

  // The URL names the action (build-action-plan); the tracked origin names
  // the entry point (action-plan).
  return match(from)
    .with('build-action-plan', () => ({
      labels: {
        title: t(
          'login.actionPlan.login.title',
          'Connectez-vous pour accéder à votre plan d’action'
        ),
        buttonLabel: t(
          'login.actionPlan.login.buttonLabel',
          'Me connecter et voir mon plan d’action'
        ),
      },
      redirectPathname: ACTIONS_MY_PLAN_PATH,
      from: 'action-plan' as AuthOrigin,
      intent: 'save-action-plan' as Intent,
    }))
    .otherwise(() => ({
      labels: {
        title: t(
          'login.default.login.title',
          'Accédez à votre espace Nos Gestes Climat'
        ),
        buttonLabel: t('signIn.emailForm.buttonLabel', 'Accéder à mon espace'),
      },
      redirectPathname: MON_ESPACE_PATH,
      from: (from ?? 'direct') as AuthOrigin,
      intent: 'create-account' as Intent,
    }))
}
