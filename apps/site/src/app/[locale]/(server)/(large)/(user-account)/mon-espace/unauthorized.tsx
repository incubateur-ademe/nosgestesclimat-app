import { AUTHORIZED_FROM_SEARCH_PARAMS_VALUES } from '@/app/[locale]/(server)/(large)/(user-account)/(login)/_constants/search-params'
import { CONNEXION_PATH } from '@/constants/urls/paths'
import { redirect } from 'next/navigation'

export default function UnauthorizedPage() {
  redirect(
    `${CONNEXION_PATH}?from=${AUTHORIZED_FROM_SEARCH_PARAMS_VALUES.unauthorized}`
  )
}
