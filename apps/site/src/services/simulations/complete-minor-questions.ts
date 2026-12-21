'use server'

import { addOrUpdateContact } from '@/adapters/brevoClient'
import {
  END_PAGE_PATH,
  GROUP_RESULTS_ROUTE_PATTERN,
} from '@/constants/urls/paths'
import { getLocaleFromHeaders } from '@/helpers/server/getLocaleForNotFoundOrUnautorizedPage'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Logger } from '@nosgestesclimat/core/features/logger/index'
import { type CompleteMinorQuestionsError } from '@nosgestesclimat/core/features/simulations/errors/simulations.error'
import { createCompleteMinorQuestions } from '@nosgestesclimat/core/features/simulations/services/complete-minor-questions.service'
import { type Result } from '@nosgestesclimat/core/lib/result'
import { validatePayload } from '@nosgestesclimat/core/lib/validate-payload'
import { revalidatePath } from 'next/cache'
import { redirect, unauthorized } from 'next/navigation'
import { after } from 'next/server'
import { match, P } from 'ts-pattern'
import {
  type CompleteMinorQuestionsPayload,
  CompleteMinorQuestionsPayloadSchema,
} from './complete-minor-questions-payload.schema'
import { ensureSimulationModel } from './ensure-simulation-model'
import { waitForSimulationComputation } from './wait-for-simulation-computation'

const completeMinorQuestionsService = createCompleteMinorQuestions({
  logger,
  addOrUpdateContact,
  // The action redirects: side effects must outlive the request.
  backgroundTaskRunner: after,
})

export const completeMinorQuestions = logger.withSpan(
  'site.action.completeMinorQuestions',
  ({ id }: CompleteMinorQuestionsPayload) => ({ simulationId: id }),
  async ({
    logger,
    ...payload
  }: CompleteMinorQuestionsPayload & { logger: Logger }): Promise<Result<
    never,
    CompleteMinorQuestionsError
  > | void> => {
    const session = await getUserSession()
    if (!session) unauthorized()

    const parsed = validatePayload(CompleteMinorQuestionsPayloadSchema, payload)
    if (!parsed.success) {
      logger.warn(parsed.error)
      return parsed
    }

    const { id, status, situation, foldedSteps, computedResults } = parsed.data

    const { model } = await ensureSimulationModel(parsed.data, logger)

    const result = await completeMinorQuestionsService({
      userSession: session,
      simulationId: id,
      status,
      model,
      situation,
      foldedSteps: foldedSteps as DottedName[],
      computedResults,
      locale: await getLocaleFromHeaders(),
    })

    if (!result.success) {
      match(result.error.code)
        .with(
          P.union(
            'invalid_payload',
            'simulation_invalid_model',
            'simulation_not_found',
            'simulation_incomplete',
            'zero_footprint'
          ),
          () => logger.error(result.error)
        )
        .with('simulation_completed', () => logger.warn(result.error))
        .exhaustive()
      return result
    }

    await waitForSimulationComputation(id)

    revalidatePath(END_PAGE_PATH, 'layout')

    const { groups } = result.data

    if (groups.length) revalidatePath(GROUP_RESULTS_ROUTE_PATTERN, 'page')

    redirect(END_PAGE_PATH)
  }
)
