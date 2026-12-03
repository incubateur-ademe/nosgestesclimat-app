'use client'

import Trans from '@/components/translation/trans/TransClient'
import Button from '@/design-system/buttons/Button'
import Emoji from '@/design-system/utils/Emoji'
import { getLocalizedPath } from '@/helpers/language/getLocalizedPath'
import { getLinkToGroupInvitation } from '@/helpers/navigation/groupPages'
import { useIsClient } from '@/hooks/useIsClient'
import { useLocale } from '@/hooks/useLocale'
import type { Group } from '@/types/groups'
import {
  UTM_MEDIUM_KEY,
  UTM_SOURCE_KEY,
} from '@nosgestesclimat/core/features/tracking/utm'
import { Copy, Share2, UserPlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const SubmitButton = ({
  isShareDefined,
  handleShare,
  isCopied,
}: {
  isShareDefined: boolean
  handleShare: () => void
  isCopied: boolean
}) => {
  return (
    <Button
      variant="outlined"
      className="flex justify-center gap-2 whitespace-nowrap"
      onClick={() => {
        handleShare()
      }}
      data-testid="invite-button">
      {isShareDefined ? (
        <Share2 aria-hidden className="h-4 w-4" />
      ) : (
        <Copy aria-hidden className="h-4 w-4" />
      )}
      {isShareDefined && <Trans>Partager</Trans>}
      {!isShareDefined &&
        (isCopied ? <Trans>Copié !</Trans> : <Trans>Copier le lien</Trans>)}
    </Button>
  )
}

export default function InviteBlock({ group }: { group: Group }) {
  const [isCopied, setIsCopied] = useState(false)

  const isClient = useIsClient()
  const locale = useLocale()

  const timeoutRef = useRef<NodeJS.Timeout>(undefined)

  // Only known after mount: resolving it during the first render would make the
  // server and client markup disagree, flipping the button label on hydration.
  const shouldUseShareAPI =
    isClient && 'share' in navigator && window.innerWidth <= 768

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  // Built on demand (in an event handler) so it never runs on the server.
  const getSharedURL = () =>
    `${window.location.origin}${getLocalizedPath(
      locale,
      getLinkToGroupInvitation({ group })
    )}&${UTM_MEDIUM_KEY}=sharelink&${UTM_SOURCE_KEY}=NGC`

  const handleCopy = async () => {
    await navigator.clipboard.writeText(getSharedURL())
    setIsCopied(true)
    timeoutRef.current = setTimeout(() => setIsCopied(false), 3000)
  }

  const handleShare = async () => {
    if (shouldUseShareAPI) {
      await navigator
        .share({
          url: getSharedURL(),
          title: 'Rejoindre mon groupe',
        })
        .catch(handleCopy)
    } else {
      await handleCopy()
    }
  }

  const hasMoreThanOneMember = group?.participants?.length > 1

  return (
    <div className="border-secondary-300 mt-4 flex flex-col justify-between gap-4 rounded-lg border-2 border-dashed px-5 py-4 md:flex-row md:items-center">
      <div className="flex items-center gap-4">
        <span className="bg-secondary-100 text-secondary-800 flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
          <UserPlus aria-hidden className="h-5 w-5" />
        </span>
        <p className="mb-0 text-sm md:text-base">
          <strong className="block">
            {hasMoreThanOneMember ? (
              <Trans>Agrandissez le groupe</Trans>
            ) : (
              <Trans i18nKey="results.groups.invite.first">
                Vous êtes le premier <Emoji className="mx-1">🥳</Emoji> mais
                vous êtes seul·e… <Emoji>🥲</Emoji>
              </Trans>
            )}
          </strong>
          {hasMoreThanOneMember ? (
            <Trans>
              Plus vous êtes nombreux, plus la comparaison est intéressante.
            </Trans>
          ) : (
            <Trans>
              Partagez cette page à vos proches pour leur permettre de rejoindre
              votre groupe.
            </Trans>
          )}
        </p>
      </div>
      <SubmitButton
        isShareDefined={shouldUseShareAPI}
        isCopied={isCopied}
        handleShare={handleShare}
      />
    </div>
  )
}
