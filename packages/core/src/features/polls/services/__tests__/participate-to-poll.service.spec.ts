import { afterEach, describe, expect, it, vi } from 'vitest'
import { success } from '../../../../lib/result.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import type { AppUser } from '../../../auth/types/user-session.ts'
import { TemplateIds } from '../../../emails/email.constant.ts'
import type { Model } from '../../../models/types/model.ts'
import { organisationFactory } from '../../../organisations/factories/organisation.factory.ts'
import { SimulationNotFoundError } from '../../../simulations/errors/simulations.error.ts'
import { computedResultsFactory } from '../../../simulations/factories/computed-results.factory.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import { findSimulationById } from '../../../simulations/repository/simulation.repository.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { PollNotFoundError } from '../../errors/polls.error.ts'
import { pollFactory } from '../../factories/poll.factory.ts'
import { createPollParticipation } from '../../repositories/poll-participation.repository.ts'
import { getPollStatsComputationStatus } from '../../stats/repositories/poll-stats-computations.repository.ts'
import { createParticipateToPoll } from '../participate-to-poll.service.ts'

describe('participateToPoll', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  describe('starting a new simulation', () => {
    it('creates the simulation and enters it in the poll', async () => {
      const { participateToPoll } = setup()
      const user = await userFactory.create()
      const { poll } = await campaign()

      const result = await participateToPoll({
        userSession: unverified(user),
        pollId: poll.id,
        locale: 'fr',
        model,
      })

      expect(result).toEqual({
        success: true,
        data: { simulationId: expect.any(String) },
      })

      const { simulationId } = (result as { data: { simulationId: string } })
        .data
      expect(
        await findSimulationById({ id: simulationId, userId: user.id })
      ).toEqual({
        id: simulationId,
        date: expect.any(Date),
        model,
        status: 'not_started',
        situation: {},
        foldedSteps: [],
        lockedFoldedSteps: [],
        computedResults: computedResultsFactory.empty().build(),
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        userId: user.id,
      })
    })

    it('does not email when the simulation is not yet answered', async () => {
      const { participateToPoll, sendEmail, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const { poll } = await campaign()

      await participateToPoll({
        userSession: verified(user),
        pollId: poll.id,
        locale: 'fr',
        model,
      })
      await settleBackground()

      expect(sendEmail).not.toHaveBeenCalled()
    })
    it('does not enqueue a poll stats recomputation for a simulation to answer', async () => {
      const { participateToPoll, settleBackground } = setup()
      const user = await userFactory.create()
      const { poll } = await campaign()

      await participateToPoll({
        userSession: unverified(user),
        pollId: poll.id,
        locale: 'fr',
        model,
      })
      await settleBackground()

      expect(await prisma.pollStatsComputation.count()).toBe(0)
    })
  })

  describe('reusing a completed simulation', () => {
    it('enqueues a poll stats recomputation', async () => {
      const { participateToPoll, settleBackground } = setup()
      const user = await userFactory.create()
      const { poll } = await campaign()
      const simulation = await completedSimulation(user.id)

      await participateToPoll({
        userSession: unverified(user),
        pollId: poll.id,
        locale: 'fr',
        reuseSimulationId: simulation.id,
      })
      await settleBackground()

      expect(await getPollStatsComputationStatus(poll.id)).toEqual(
        expect.objectContaining({ status: 'pending' })
      )
    })

    it('adds the membership without touching the simulation', async () => {
      const { participateToPoll } = setup()
      const user = await userFactory.create()
      const { poll } = await campaign()
      const simulation = await completedSimulation(user.id)

      const result = await participateToPoll({
        userSession: unverified(user),
        pollId: poll.id,
        locale: 'fr',
        reuseSimulationId: simulation.id,
      })

      expect(result).toEqual({
        success: true,
        data: { simulationId: simulation.id },
      })
      expect(
        await prisma.simulation.count({ where: { userId: user.id } })
      ).toBe(1)
      expect(
        await findSimulationById({ id: simulation.id, userId: user.id })
      ).toEqual(
        expect.objectContaining({
          status: 'full_result_seen',
          updatedAt: simulation.updatedAt,
          situation: simulation.situation,
        })
      )
    })

    it('tells an authenticated user they joined the campaign', async () => {
      const { participateToPoll, sendEmail, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const { poll, organisation } = await campaign()
      const simulation = await completedSimulation(user.id)

      await participateToPoll({
        userSession: verified(user),
        pollId: poll.id,
        locale: 'fr',
        reuseSimulationId: simulation.id,
      })
      await settleBackground()

      expect(sendEmail).toHaveBeenCalledWith({
        email: user.email,
        templateId: TemplateIds.fr.ORGANISATION_JOINED,
        params: expect.objectContaining({
          ORGANISATION_NAME: organisation.name,
          DETAILED_VIEW_URL: expect.stringContaining(
            `/organisations/${organisation.slug}/campagnes/${poll.slug}`
          ),
          SIMULATION_URL: expect.stringContaining(`sid=${simulation.id}`),
        }),
      })
    })

    it('does not email an unverified user', async () => {
      const { participateToPoll, sendEmail, settleBackground } = setup()
      const user = await userFactory.create()
      const { poll } = await campaign()
      const simulation = await completedSimulation(user.id)

      await participateToPoll({
        userSession: unverified(user),
        pollId: poll.id,
        locale: 'fr',
        reuseSimulationId: simulation.id,
      })
      await settleBackground()

      expect(sendEmail).not.toHaveBeenCalled()
    })

    it('does not email when the user had already entered the poll', async () => {
      const { participateToPoll, sendEmail, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const { poll } = await campaign()
      const [first, second] = await Promise.all([
        completedSimulation(user.id),
        completedSimulation(user.id),
      ])
      await createPollParticipation({
        pollId: poll.id,
        simulationId: first.id,
      })

      await participateToPoll({
        userSession: verified(user),
        pollId: poll.id,
        locale: 'fr',
        reuseSimulationId: second.id,
      })
      await settleBackground()

      expect(sendEmail).not.toHaveBeenCalled()
      expect(
        await prisma.simulationPoll.count({ where: { pollId: poll.id } })
      ).toBe(2)
    })

    it('does not duplicate or email when the simulation is already in the poll', async () => {
      const { participateToPoll, sendEmail, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const { poll } = await campaign()
      const simulation = await completedSimulation(user.id)
      await createPollParticipation({
        pollId: poll.id,
        simulationId: simulation.id,
      })

      const result = await participateToPoll({
        userSession: verified(user),
        pollId: poll.id,
        locale: 'fr',
        reuseSimulationId: simulation.id,
      })
      await settleBackground()

      expect(result).toEqual({
        success: true,
        data: { simulationId: simulation.id },
      })
      expect(
        await prisma.simulationPoll.count({ where: { pollId: poll.id } })
      ).toBe(1)
      expect(sendEmail).not.toHaveBeenCalled()
    })

    it('does not email for a simulation still in progress', async () => {
      const { participateToPoll, sendEmail, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const { poll } = await campaign()
      const simulation = await simulationFactory
        .withModelRegion('FR')
        .withStatus('answering_major_questions')
        .params({ userId: user.id })
        .create()

      await participateToPoll({
        userSession: verified(user),
        pollId: poll.id,
        locale: 'fr',
        reuseSimulationId: simulation.id,
      })
      await settleBackground()

      expect(sendEmail).not.toHaveBeenCalled()
    })
  })

  describe('when it cannot be done', () => {
    it('fails with poll_not_found for an unknown poll', async () => {
      const { participateToPoll } = setup()
      const user = await userFactory.create()

      const result = await participateToPoll({
        userSession: unverified(user),
        pollId: '00000000-0000-0000-0000-000000000000',
        locale: 'fr',
        model,
      })

      expect(result).toEqual({ success: false, error: new PollNotFoundError() })
      expect(await prisma.simulation.count()).toBe(0)
    })

    it('fails with simulation_not_found for a simulation owned by another user', async () => {
      const { participateToPoll } = setup()
      const [user, other] = await Promise.all([
        userFactory.create(),
        userFactory.create(),
      ])
      const { poll } = await campaign()
      const simulation = await completedSimulation(other.id)

      const result = await participateToPoll({
        userSession: unverified(user),
        pollId: poll.id,
        locale: 'fr',
        reuseSimulationId: simulation.id,
      })

      expect(result).toEqual({
        success: false,
        error: new SimulationNotFoundError(),
      })
      expect(await prisma.simulationPoll.count()).toBe(0)
    })

    it('logs and reports an email that could not be sent', async () => {
      const { participateToPoll, sendEmail, logger, settleBackground } = setup()
      const error = new Error('brevo is down')
      sendEmail.mockResolvedValue({ success: false, error })
      const user = await userFactory.verified().create()
      const { poll } = await campaign()
      const simulation = await completedSimulation(user.id)

      const result = await participateToPoll({
        userSession: verified(user),
        pollId: poll.id,
        locale: 'fr',
        reuseSimulationId: simulation.id,
      })
      await settleBackground()

      // The membership is what the user asked for: a failed email does not
      // undo it.
      expect(result).toEqual({
        success: true,
        data: { simulationId: simulation.id },
      })
      // The service binds `pollId` for its own context and the side effect's,
      // `simulationId` for the side effect it hands to `runSideEffect`.
      expect(logger.error).toHaveBeenCalledWith(error)
      expect(logger.child).toHaveBeenCalledWith({ pollId: poll.id })
      expect(logger.child).toHaveBeenCalledWith({ simulationId: simulation.id })
    })
  })
})

const origin = 'https://nosgestesclimat.fr'

const setup = () => {
  const logger = createTestLogger()
  const sendEmail = vi.fn().mockResolvedValue(success())
  const backgroundTasks: Promise<void>[] = []
  const backgroundTaskRunner = vi.fn((task: () => Promise<void>) => {
    backgroundTasks.push(task())
  })

  return {
    logger,
    sendEmail,
    backgroundTaskRunner,
    participateToPoll: createParticipateToPoll({
      logger,
      sendEmail,
      origin,
      backgroundTaskRunner,
    }),
    settleBackground: () => Promise.all(backgroundTasks),
  }
}

const campaign = async () => {
  const organisation = await organisationFactory.create()
  const poll = await pollFactory.withOrganisation(organisation).create()
  return { poll, organisation }
}

const verified = (user: { id: string; email: string }): AppUser => ({
  id: user.id,
  email: user.email,
  isAuth: true,
})

const unverified = (user: { id: string }): AppUser => ({
  id: user.id,
  isAuth: false,
})

const completedSimulation = (userId: string) =>
  simulationFactory
    .withModelRegion('FR')
    .withStatus('full_result_seen')
    .params({ userId })
    .create()

const model: Model = {
  region: 'FR',
  locale: 'fr',
  version: { publishedTag: '4.16.1' },
}
