import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Situation } from 'publicodes'
import type { BackgroundTaskRunner } from '../../../lib/background-task-runner.ts'
import { invariant } from '../../../lib/invariant.ts'
import type { Result } from '../../../lib/result.ts'
import { failure, success } from '../../../lib/result.ts'
import { runSideEffect } from '../../../lib/run-side-effect.ts'
import { transaction } from '../../../lib/transaction.ts'
import type { AppUser } from '../../auth/types/user-session.ts'
import { Attributes } from '../../emails/email.constant.ts'
import type { AddOrUpdateContact, SendEmail } from '../../emails/types.ts'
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
import {
  createSimulationComputation,
  upsertPendingSimulationComputation,
} from '../../simulation-computation/repositories/simulation-computations.repository.ts'
import { findUserById } from '../../users/repositories/users.repository.ts'
import { mapComputedResultsToContactAttributes } from '../emails/map-computed-results-to-contact-attributes.ts'
import {
  createGroupCreatedEmail,
  createGroupJoinedEmail,
  createPollJoinedEmail,
} from '../emails/simulation-emails.ts'
import {
  type CompleteSimulationError,
  SimulationCompletedError,
  SimulationIncompleteError,
  SimulationInvalidModelStringError,
  SimulationNotFoundError,
  ZeroFootprintError,
} from '../errors/simulations.error.ts'
import {
  isCompletionSimulationStatus,
  isSimulationEditable,
} from '../helpers/simulation-guards.ts'
import {
  findSimulationById,
  updateSimulation,
} from '../repository/simulation.repository.ts'
import type { ComputedResults } from '../validators/computed-results.schema.ts'
import type { SimulationStatus } from '../validators/simulation.schema.ts'

interface CompleteSimulationDependencies {
  logger: Logger
  addOrUpdateContact: AddOrUpdateContact
  sendEmail: SendEmail
  /** Public origin the emails link back to */
  origin: string
  /** Runs the post-completion side effects outside of the request lifecycle */
  backgroundTaskRunner: BackgroundTaskRunner
}

export function createCompleteSimulation({
  logger,
  addOrUpdateContact,
  sendEmail,
  origin,
  backgroundTaskRunner,
}: CompleteSimulationDependencies) {
  return logger.withSpan(
    'core.service.completeSimulation',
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
      /** The model the client ran the test with; persisted with the completion. */
      model: string
      situation: Situation<DottedName>
      foldedSteps: DottedName[]
      computedResults: ComputedResults
      locale: ISOSupportedLanguage
      logger: Logger
    }): Promise<
      Result<
        { groups: Group[]; polls: PollSummary[]; isMinorCompletion: boolean },
        CompleteSimulationError
      >
    > => {
      const userId = userSession.id

      if (!isCompletionSimulationStatus(status)) {
        return failure(new SimulationIncompleteError())
      }
      if (computedResults.carbone.bilan === 0) {
        return failure(new ZeroFootprintError())
      }

      // The client's model is the one its answers were given against — never
      // substituted by the persisted one, which can be stale.
      const clientModel = parseModel(model)
      if (!clientModel)
        return failure(new SimulationInvalidModelStringError(model))

      const simulation = await findSimulationById({
        id: simulationId,
        userId,
      })
      if (!simulation) return failure(new SimulationNotFoundError())
      if (!isSimulationEditable(simulation))
        return failure(new SimulationCompletedError())

      const isMinorCompletion =
        simulation.status === 'answering_minor_questions'
      if (isMinorCompletion && status !== 'full_result_seen') {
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
            status,
            computedResults,
            model: serializeModel(clientModel),
          },
          tx
        )
        if (!update.success) return update

        if (isModelSupportedForComputation) {
          if (isMinorCompletion) {
            await upsertPendingSimulationComputation(simulationId, tx)
          } else {
            const computation = await createSimulationComputation(
              simulationId,
              tx
            )
            if (!computation.success) return computation
          }
        }

        // The completed simulation changes the poll totals; every poll it belongs
        // to is queued for a full recomputation.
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

      if (!userSession.isAuth) {
        return success({ groups, polls, isMinorCompletion })
      }

      runSideEffect(
        'addOrUpdateContact',
        { logger, backgroundTaskRunner },
        () =>
          addOrUpdateContact({
            email: userSession.email,
            attributes: {
              [Attributes.USER_ID]: userId,
              [Attributes.LAST_SIMULATION_DATE]: simulation.date.toISOString(),
              [Attributes.LANGUAGE]: locale,
              ...mapComputedResultsToContactAttributes(computedResults, locale),
            },
          })
      )

      if (!isMinorCompletion) {
        runSideEffect(
          'joinedEmail',
          { logger, backgroundTaskRunner },
          async () => {
            // The most recent membership is the one the user just completed.
            const lastPoll = polls[0]
            if (lastPoll) {
              return sendEmail(
                createPollJoinedEmail({
                  organisation: lastPoll.organisation,
                  simulationId,
                  locale,
                  origin,
                  email: userSession.email,
                  poll: lastPoll,
                })
              )
            }

            const lastGroup = groups[0]
            if (lastGroup) {
              const user = await findUserById(userId)
              invariant(user && user.email) // safe as retrieve by reliable ids
              const params = {
                group: lastGroup,
                origin,
                user,
              }

              return lastGroup.administratorId === userId
                ? sendEmail(createGroupCreatedEmail(params))
                : sendEmail(createGroupJoinedEmail(params))
            }

            return success()
          }
        )
      }

      return success({
        groups,
        polls,
        isMinorCompletion,
      })
    }
  )
}
