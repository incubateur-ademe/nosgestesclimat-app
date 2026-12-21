'use server'

import { END_PAGE_PATH, SIMULATOR_PATH } from '@/constants/urls/paths'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import type { Logger } from '@nosgestesclimat/core/features/logger/index'
import { type StartMinorQuestionsError } from '@nosgestesclimat/core/features/simulations/errors/simulations.error'
import { startMinorQuestions as startMinorQuestionsService } from '@nosgestesclimat/core/features/simulations/services/start-minor-questions.service'
import { type Result } from '@nosgestesclimat/core/lib/result'
import { validatePayload } from '@nosgestesclimat/core/lib/validate-payload'
import { revalidatePath } from 'next/cache'
import { redirect, unauthorized } from 'next/navigation'
import { match, P } from 'ts-pattern'
import * as v from 'valibot'

const StartMinorQuestionsPayloadSchema = v.strictObject({
  simulationId: v.pipe(v.string(), v.uuid()),
})

export const startMinorQuestions = logger.withSpan(
  'site.action.startMinorQuestions',
  ['simulationId'],
  async ({
    simulationId,
    logger,
  }: {
    simulationId: string
    logger: Logger
  }): Promise<Result<never, StartMinorQuestionsError> | void> => {
    const session = await getUserSession()
    if (!session) unauthorized()

    const parsed = validatePayload(StartMinorQuestionsPayloadSchema, {
      simulationId,
    })
    if (!parsed.success) {
      logger.warn(parsed.error)
      return parsed
    }

    const result = await startMinorQuestionsService({
      userId: session.id,
      simulationId: parsed.data.simulationId,
    })

    if (!result.success) {
      match(result.error.code)
        .with(
          P.union(
            'invalid_payload',
            'simulation_not_found',
            'simulation_incomplete'
          ),
          () => logger.error(result.error)
        )
        .with('simulation_completed', () => logger.warn(result.error))
        .exhaustive()
      return result
    }

    revalidatePath(END_PAGE_PATH, 'layout')
    redirect(SIMULATOR_PATH)
  }
)
