import type { Participant } from '@/types/groups'
import { getParticipantFootprint } from './getParticipantFootprint'

export const sortParticipantsByFootprint = (
  participants: Participant[]
): Participant[] =>
  participants.toSorted((participantA, participantB) => {
    const footprintA = getParticipantFootprint(participantA)
    const footprintB = getParticipantFootprint(participantB)

    if (footprintA === undefined) {
      return footprintB === undefined ? 0 : 1
    }

    if (footprintB === undefined) {
      return -1
    }

    return footprintA - footprintB
  })
