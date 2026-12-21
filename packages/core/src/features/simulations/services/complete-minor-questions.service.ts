import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Situation } from 'publicodes'
import type { BackgroundTaskRunner } from '../../../lib/background-task-runner.ts'
import type { Result } from '../../../lib/result.ts'
import { failure, success } from '../../../lib/result.ts'
import { runSideEffect } from '../../../lib/run-side-effect.ts'
import { transaction } from '../../../lib/transaction.ts'
import type { AppUser } from '../../auth/types/user-session.ts'
import { Attributes } from '../../emails/email.constant.ts'
import type { AddOrUpdateContact } from '../../emails/types.ts'
import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import { findManyGroupsBySimulationId } from '../../groups/repositories/group.repository.ts'
import type { Group } from '../../groups/types/group.ts'
import type { Logger } from '../../logger/index.ts'
import {
  parseModel,
  serializeModel,
} from '../../models/helpers/model-versions.ts'
import { findManyPollSummariesBySimulationId } from '../../polls/repositories/poll.repository.ts'
import { enqueuePollStatsComputation } from '../../polls/stats/services/enqueue-poll-stats-computation.ts'
import type { PollSummary } from '../../polls/types/poll.ts'
import { isModelSupported } from '../../simulation-computation/model-support/is-model-supported.ts'
import { upsertPendingSimulationComputation } from '../../simulation-computation/repositories/simulation-computations.repository.ts'
import { mapComputedResultsToContactAttributes } from '../emails/map-computed-results-to-contact-attributes.ts'
import {
  type CompleteMinorQuestionsError,
  SimulationCompletedError,
  SimulationIncompleteError,
  SimulationInvalidModelStringError,
  SimulationNotFoundError,
  ZeroFootprintError,
} from '../errors/simulations.error.ts'
import {
  findSimulationById,
  updateSimulation,
} from '../repository/simulation.repository.ts'
import type { ComputedResults } from '../validators/computed-results.schema.ts'
import type { SimulationStatus } from '../validators/simulation.schema.ts'

interface CompleteMinorQuestionsDependencies {
  logger: Logger
  addOrUpdateContact: AddOrUpdateContact
  /** Runs the post-completion side effects outside of the request lifecycle */
  backgroundTaskRunner: BackgroundTaskRunner
}

/** Finalizes the minor questions phase in place and schedules an atomic server recomputation. */
export function createCompleteMinorQuestions({
  logger,
  addOrUpdateContact,
  backgroundTaskRunner,
}: CompleteMinorQuestionsDependencies) {
  return logger.withSpan(
    'core.service.completeMinorQuestions',
    ['simulationId', 'model'],
    async ({
      userSession,
      simulationId,
      status,
      model,
      situation,
      foldedSteps,
      computedResults,
      locale,
      logger,
    }: {
      userSession: AppUser
      simulationId: string
      status: SimulationStatus
      /** The model the client ran the minor questions with; persisted with completion. */
      model: string
      situation: Situation<DottedName>
      foldedSteps: DottedName[]
      computedResults: ComputedResults
      locale: ISOSupportedLanguage
      logger: Logger
    }): Promise<
      Result<
        { groups: Group[]; polls: PollSummary[] },
        CompleteMinorQuestionsError
      >
    > => {
      const userId = userSession.id

      if (status !== 'full_result_seen') {
        return failure(new SimulationIncompleteError())
      }
      if (computedResults.carbone.bilan === 0) {
        return failure(new ZeroFootprintError())
      }

      const clientModel = parseModel(model)
      if (!clientModel) {
        return failure(new SimulationInvalidModelStringError(model))
      }

      const simulation = await findSimulationById({
        id: simulationId,
        userId,
      })
      if (!simulation) return failure(new SimulationNotFoundError())
      if (simulation.status === 'full_result_seen') {
        return failure(new SimulationCompletedError())
      }
      if (simulation.status !== 'answering_minor_questions') {
        return failure(new SimulationIncompleteError())
      }

      const isModelSupportedForComputation = isModelSupported(clientModel)
      if (!isModelSupportedForComputation) {
        logger.warn('Unsupported model', {
          model: clientModel,
        })
      }

      const polls = await findManyPollSummariesBySimulationId({
        simulationId,
      })

      const updated = await transaction(async (tx) => {
        const update = await updateSimulation(
          {
            id: simulationId,
            userId,
            situation,
            foldedSteps,
            status: 'full_result_seen',
            computedResults,
            model: serializeModel(clientModel),
          },
          tx
        )
        if (!update.success) return update

        if (isModelSupportedForComputation) {
          await upsertPendingSimulationComputation(simulationId, tx)
        }

        for (const { id } of polls) {
          const enqueued = await enqueuePollStatsComputation(id, tx)
          if (!enqueued.success) return enqueued
        }

        return success()
      })

      if (!updated.success) return updated

      const groups = await findManyGroupsBySimulationId({
        simulationId,
      })

      if (userSession.isAuth) {
        runSideEffect(
          'addOrUpdateContact',
          { logger, backgroundTaskRunner },
          () =>
            addOrUpdateContact({
              email: userSession.email,
              attributes: {
                [Attributes.USER_ID]: userId,
                [Attributes.LAST_SIMULATION_DATE]:
                  simulation.date.toISOString(),
                ...mapComputedResultsToContactAttributes(
                  computedResults,
                  locale
                ),
              },
            })
        )
      }

      return success({
        groups,
        polls,
      })
    }
  )
}
