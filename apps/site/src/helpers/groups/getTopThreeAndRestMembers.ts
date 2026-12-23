import type { Participant } from '@/types/groups'
import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { getParticipantFootprint } from './getParticipantFootprint'
import { sortParticipantsByFootprint } from './sortParticipantsByFootprint'

function isInTopThree({
  topThreeMembers,
  currentMember,
}: {
  topThreeMembers: Participant[]
  currentMember: Participant
}) {
  return (
    topThreeMembers.length < 3 &&
    getParticipantFootprint(currentMember) !== undefined
  )
}

export const getTopThreeAndRestMembers = (members: Participant[] = []) =>
  sortParticipantsByFootprint(members).reduce<{
    topThreeMembers: Participant[]
    restOfMembers: Participant[]
    membersWithUncompletedSimulations: Participant[]
  }>(
    (acc, member) => {
      if (!isSimulationCompleted(member.simulation)) {
        acc.membersWithUncompletedSimulations.push(member)
        return acc
      }

      if (
        isInTopThree({
          topThreeMembers: acc.topThreeMembers,
          currentMember: member,
        })
      ) {
        acc.topThreeMembers.push(member)
      } else {
        acc.restOfMembers.push(member)
      }
      return acc
    },
    {
      topThreeMembers: [],
      restOfMembers: [],
      membersWithUncompletedSimulations: [],
    }
  )
