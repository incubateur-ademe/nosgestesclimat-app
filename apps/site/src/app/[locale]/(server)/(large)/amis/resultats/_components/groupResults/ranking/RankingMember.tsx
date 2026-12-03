'use client'

import TrashIcon from '@/components/icons/TrashIcon'
import Trans from '@/components/translation/trans/TransClient'
import { carboneMetric } from '@/constants/model/metric'
import Badge from '@/design-system/layout/Badge'
import ConfirmationModal from '@/design-system/modals/ConfirmationModal'
import { formatFootprint } from '@/helpers/formatters/formatFootprint'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import logger from '@/logger/logger.browser'
import type { Group, Participant } from '@/types/groups'
import type { Metrics } from '@incubateur-ademe/nosgestesclimat'
import type { AppUser } from '@nosgestesclimat/core/features/auth/types/user-session'
import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { toError } from '@nosgestesclimat/core/lib/to-error'
import { cn } from 'cn'
import isMobile from 'is-mobile'
import { useState, useTransition } from 'react'
import { getParticipantName } from '../../../../_helpers/getParticipantName'
import { isGroupOwner } from '../../../../_helpers/isGroupOwner'
import { removeParticipantAction } from '../../../_actions/remove-participant.action'

const PODIUM_BACKGROUNDS = ['bg-primary-200', 'bg-primary-100', 'bg-primary-50']

export default function RankingMember({
  participant,
  index,
  isCurrentMember,
  group,
  metric,
  user,
  canManageParticipants = true,
  className,
}: {
  index: number
  isCurrentMember?: boolean
  group: Group
  participant: Participant
  metric: Metrics
  user: AppUser
  canManageParticipants?: boolean
  className?: string
}) {
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false)

  const { t } = useClientTranslation()

  const shouldUseAbbreviation = isMobile()

  const isOwner = canManageParticipants && isGroupOwner(group, user)

  const participantName = getParticipantName({ t, participant })

  const [isPending, startTransition] = useTransition()

  const { formattedValue, unit } = formatFootprint(
    participant.simulation.computedResults?.[metric]?.bilan ?? '',
    {
      metric,
      shouldUseAbbreviation,
    }
  )

  const suffix = metric === carboneMetric ? t('CO₂e / an') : t('/ jour')

  const isCompleted = isSimulationCompleted(participant.simulation)
  const isOnPodium = isCompleted && index < PODIUM_BACKGROUNDS.length

  const quantity = !isCompleted ? (
    <span className="text-sm text-gray-600">
      <Trans>En cours</Trans>
    </span>
  ) : participant.simulation.computedResults?.[metric]?.bilan ? (
    <span className="m-none leading-[160%]">
      <strong>{formattedValue}</strong>{' '}
      <span className="text-sm">
        {unit} {suffix}
      </span>
    </span>
  ) : (
    '...'
  )

  function handleDelete() {
    startTransition(async () => {
      try {
        await removeParticipantAction({
          participantId: participant.id,
          groupId: group.id,
        })

        setIsConfirmationModalOpen(false)
      } catch (error) {
        logger.error(toError(error), {
          scope: 'site.interaction.removeParticipant',
        })
      }
    })
  }

  return (
    <li
      className={cn(
        'flex items-center gap-3 rounded-lg px-4 py-3 md:px-5',
        (isOnPodium && PODIUM_BACKGROUNDS[index]) || 'bg-gray-50',
        className
      )}>
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
          isOnPodium
            ? 'bg-primary-700 text-white'
            : 'border-primary-200 text-primary-700 border bg-white'
        )}>
        {isCompleted ? index + 1 : '–'}
      </span>

      <span className="flex min-w-0 flex-1 items-center text-sm md:text-base">
        <span className="truncate" data-testid="participant-name">
          {participantName}
        </span>

        {isCurrentMember && (
          <Badge
            className="text-secondary-800 bg-secondary-100 ml-2 rounded-full border-none text-xs"
            data-testid="current-member-badge">
            <Trans>Vous</Trans>
          </Badge>
        )}
      </span>

      <div className="shrink-0 whitespace-nowrap">{quantity}</div>

      {isOwner &&
        (isCurrentMember ? (
          // Add a gap to keep the layout consistent
          <div className="w-6" />
        ) : (
          <>
            <button
              onClick={() => setIsConfirmationModalOpen(true)}
              className="focus:ring-primary-700 inline-flex h-6 w-6 items-center justify-center p-0! transition-colors focus:ring-2 focus:ring-offset-3 focus:outline-hidden"
              aria-label={t('{{name}}, supprimer cette participation', {
                name: participantName,
              })}>
              <TrashIcon className="fill-default w-4" />
            </button>

            {isConfirmationModalOpen && (
              <ConfirmationModal
                onConfirm={handleDelete}
                loading={isPending}
                ariaLabel={t(
                  'group.results.rankingMember.delete.modal.ariaLabel',
                  'Fenêtre modale de confirmation de suppression du membre du groupe'
                )}
                closeModal={() => setIsConfirmationModalOpen(false)}>
                <p className="text-sm md:text-base">
                  <Trans>
                    Supprimer ce participant ? Cette opération est définitive.
                  </Trans>
                </p>
              </ConfirmationModal>
            )}
          </>
        ))}
    </li>
  )
}
