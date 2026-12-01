'use server'

import { isOrganisationAdministrator } from '@nosgestesclimat/core/features/organisations/services/is-organisation-administrator.service'
import { getPollResult as getPollResultService } from '@nosgestesclimat/core/features/polls/services/get-poll-result.service'
import type { PollResult } from '@nosgestesclimat/core/features/polls/types/poll-result'

import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import type { Logger } from '@nosgestesclimat/core/features/logger/index'
import { notFound } from 'next/navigation'

/**
 * Everything the poll result page shows, plus whether its viewer administrates
 * the organisation.
 *
 * The core use case never learns who is looking — only `userId` crosses the
 * boundary — so the organisation right is asked separately, and only for a
 * signed-in viewer: an anonymous session has no user id to look an
 * administrator up with.
 */
export const getPollResult = logger.withSpan(
  'site.action.getPollResult',
  async ({
    organisationSlug,
    pollIdOrSlug,
    logger,
  }: {
    organisationSlug: string
    pollIdOrSlug: string
    logger: Logger
  }): Promise<PollResult & { isAdmin: boolean }> => {
    const session = await getUserSession()

    const [result, isAdmin] = await Promise.all([
      getPollResultService({
        organisationSlug,
        pollIdOrSlug,
        userId: session?.id ?? null,
        logger,
      }),
      session?.isAuth
        ? isOrganisationAdministrator({
            organisationSlug,
            userId: session.id,
          })
        : false,
    ])

    if (!result) notFound()

    return { ...result, isAdmin }
  }
)
