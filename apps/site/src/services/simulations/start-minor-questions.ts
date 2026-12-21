'use server'

import { END_PAGE_PATH, SIMULATOR_PATH } from '@/constants/urls/paths'
import logger from '@/logger/logger.server'
import { getUserSession } from '@/services/auth/get-user-session'
import type { Logger } from '@nosgestesclimat/core/features/logger/index'
import { type StartMinorQuestionsError } from '@nosgestesclimat/core/features/simulations/errors/simulations.error'
import { startMinorQuestions as startMinorQuestionsService } from '@nosgestesclimat/core/features/simulations/services/start-minor-questions.service'
import { type Result } from '@nosgestesclimat/core/lib/result'
import { revalidatePath } from 'next/cache'
import { redirect, unauthorized } from 'next/navigation'
import { match, P } from 'ts-pattern'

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

    const result = await startMinorQuestionsService({
      userId: session.id,
      simulationId,
    })

    if (!result.success) {
      match(result.error.code)
        .with('simulation_not_found', () => logger.error(result.error))
        .with(P.union('simulation_incomplete', 'simulation_completed'), () =>
          logger.warn(result.error)
        )
        .exhaustive()
      return result
    }

    revalidatePath(END_PAGE_PATH, 'layout')
    redirect(SIMULATOR_PATH)
  }
)
