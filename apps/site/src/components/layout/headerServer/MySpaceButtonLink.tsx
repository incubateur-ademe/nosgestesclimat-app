'use client'

import { AUTHORIZED_FROM_SEARCH_PARAMS_VALUES } from '@/app/[locale]/(server)/(large)/(user-account)/(login)/_constants/search-params'
import Trans from '@/components/translation/trans/TransClient'
import { captureClickHeaderMonEspace } from '@/constants/tracking/trackers'
import { CONNEXION_PATH } from '@/constants/urls/paths'
import ButtonLink from '@/design-system/buttons/ButtonLink'
import { trackEvent } from '@/utils/analytics/trackEvent'

export default function MySpaceButton() {
  return (
    <ButtonLink
      variant="outlined"
      href={`${CONNEXION_PATH}?from=${AUTHORIZED_FROM_SEARCH_PARAMS_VALUES.navigation}`}
      data-testid="my-space-connexion-link"
      className="ph-no-capture"
      onClick={() => {
        trackEvent(
          captureClickHeaderMonEspace({
            status: 'unauthenticated',
          })
        )
      }}>
      <Trans i18nKey="header.monEspace.title">Mon espace</Trans>
    </ButtonLink>
  )
}
