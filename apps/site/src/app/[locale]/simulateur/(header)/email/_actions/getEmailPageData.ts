import type { Simulation } from '@/helpers/server/model/simulations'
import { getSimulationMode } from '@nosgestesclimat/core/features/simulations/helpers/get-simulation-mode'

import { getLocale } from '@/helpers/getLocale'
import { getUserSession } from '@/services/auth/get-user-session'
import { getLatestSimulationResultService } from '@/services/simulations/simulation-result.services'
import { toSimulationDto } from '@/services/simulations/simulation.dto'
import { notFound } from 'next/navigation'

interface EmailPageData {
  isSchoolMode: boolean
  hasContest: boolean
  hasPoll: boolean
  currentSimulation: Simulation
  organisationName?: string
}

export async function getEmailPageData(): Promise<EmailPageData> {
  const user = await getUserSession()
  if (!user) notFound()

  const result = await getLatestSimulationResultService({
    userId: user.id,
    withTendency: false,
    locale: await getLocale(),
  })
  if (!result) notFound()

  const poll = result.group?.type === 'poll' ? result.group.value : undefined

  const isSchoolMode = getSimulationMode(result.simulation) === 'scolaire'
  const hasContest =
    poll !== undefined &&
    (process.env.NEXT_PUBLIC_POLL_CONTEST_SLUGS ?? '')
      .split(',')
      .includes(poll.slug)

  const organisationName =
    poll && hasContest ? poll.organisation.name : undefined

  return {
    currentSimulation: toSimulationDto(result.simulation),
    isSchoolMode,
    hasContest,
    hasPoll: poll !== undefined,
    organisationName,
  }
}
