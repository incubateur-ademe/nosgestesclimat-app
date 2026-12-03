'use client'

import type { Group } from '@/types/groups'

import Trans from '@/components/translation/trans/TransClient'
import { eauMetric } from '@/constants/model/metric'
import Emoji from '@/design-system/utils/Emoji'
import { getTopThreeAndRestMembers } from '@/helpers/groups/getTopThreeAndRestMembers'
import type { Metrics } from '@incubateur-ademe/nosgestesclimat'
import type { AppUser } from '@nosgestesclimat/core/features/auth/types/user-session'
import { useState } from 'react'
import RankingMember from './ranking/RankingMember'

const MAX_NUMBER_PARTICIPANTS_TO_SHOW_BY_DEFAULT = 5

export default function Ranking({
  group,
  metric,
  user,
  canManageParticipants = true,
}: {
  group: Group
  metric: Metrics
  user: AppUser
  /** Lets the group owner remove participants from the ranking */
  canManageParticipants?: boolean
}) {
  const [isExpanded, setIsExpanded] = useState(false)

  const { topThreeMembers, restOfMembers, membersWithUncompletedSimulations } =
    getTopThreeAndRestMembers(group.participants, metric)

  const rankedMembers = [
    ...topThreeMembers,
    ...restOfMembers,
    ...membersWithUncompletedSimulations,
  ]

  const participantsLength = rankedMembers.length

  const numberOfParticipantsHiddenByDefault =
    participantsLength - MAX_NUMBER_PARTICIPANTS_TO_SHOW_BY_DEFAULT

  // Below the default rows, the current user's row replaces the last one
  const userIndex = rankedMembers.findIndex((m) => m.userId === user.id)
  const isUserCropped =
    !isExpanded && userIndex >= MAX_NUMBER_PARTICIPANTS_TO_SHOW_BY_DEFAULT

  const displayedMembers = isExpanded
    ? rankedMembers
    : rankedMembers.slice(
        0,
        MAX_NUMBER_PARTICIPANTS_TO_SHOW_BY_DEFAULT - (isUserCropped ? 1 : 0)
      )

  return (
    <>
      {metric === eauMetric && (
        <p className="border-primary-200 mb-4 rounded-lg border-2 p-2 text-sm md:max-w-[60%]">
          <Emoji>✨</Emoji>{' '}
          <Trans>
            Voici un aperçu du classement des participants en fonction de leur
            empreinte eau. Cette fonctionnalité est encore en cours de
            développement.
          </Trans>
        </p>
      )}

      <ul className="mt-2 flex flex-col gap-2">
        {displayedMembers.map((participant, index) => (
          <RankingMember
            key={participant.id}
            index={index}
            metric={metric}
            participant={participant}
            isCurrentMember={participant.userId === user.id}
            group={group}
            user={user}
            canManageParticipants={canManageParticipants}
          />
        ))}

        {isUserCropped && (
          <>
            <li aria-hidden className="text-center leading-none text-gray-500">
              ⋯
            </li>
            <RankingMember
              index={userIndex}
              metric={metric}
              participant={rankedMembers[userIndex]}
              isCurrentMember
              group={group}
              user={user}
              canManageParticipants={canManageParticipants}
              className="border-primary-700 border-2"
            />
          </>
        )}
      </ul>

      {numberOfParticipantsHiddenByDefault > 0 && !isExpanded && (
        <button
          onClick={() => setIsExpanded(true)}
          className="bg-Transparent text-primary-700 mt-4 w-full border-none text-center text-sm underline">
          {numberOfParticipantsHiddenByDefault === 1 ? (
            <Trans i18nKey="group.ranking.expand.button.label.singular">
              Afficher 1 autre participant
            </Trans>
          ) : (
            <Trans
              i18nKey="group.ranking.expand.button.label.plural"
              values={{
                croppedParticipantsLength: numberOfParticipantsHiddenByDefault,
              }}>
              Afficher les {'{{croppedParticipantsLength}}'} autres participants
            </Trans>
          )}
        </button>
      )}
    </>
  )
}
