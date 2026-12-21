import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { success } from '../../../../lib/result.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import type { AppUser } from '../../../auth/types/user-session.ts'
import { Attributes, TemplateIds } from '../../../emails/email.constant.ts'
import { EmailRequestError } from '../../../emails/errors.ts'
import { groupFactory } from '../../../groups/factories/group.factory.ts'
import {
  CURRENT_MODEL_VERSION,
  serializeModel,
} from '../../../models/helpers/model-versions.ts'
import type { ModelRegion } from '../../../models/types/model.ts'
import { pollFactory } from '../../../polls/factories/poll.factory.ts'
import { getPollStatsComputationStatus } from '../../../polls/stats/repositories/poll-stats-computations.repository.ts'
import { ComputationAlreadyExistsError } from '../../../simulation-computation/errors/simulation-computation.error.ts'
import { findSimulationComputation } from '../../../simulation-computation/repositories/simulation-computations.repository.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import {
  SimulationCompletedError,
  SimulationIncompleteError,
  SimulationInvalidModelStringError,
  SimulationNotFoundError,
  ZeroFootprintError,
} from '../../errors/simulations.error.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import { findPublicRuleEvaluationsBySimulation } from '../../repository/rule-evaluations.repository.ts'
import { findSimulationById } from '../../repository/simulation.repository.ts'
import {
  evaluateSimulationWith,
  footprintModel,
} from '../../test-utils/rule-evaluations.ts'
import type { ComputedResults } from '../../validators/computed-results.schema.ts'
import { createCompleteSimulation } from '../complete-simulation.service.ts'

describe('completeSimulation', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('persists the answers and returns the groups and polls the simulation belongs to', async () => {
    const { completeSimulation } = setup()
    const user = await userFactory.verified().create()
    const simulation = await startedSimulation(user.id)
    const { poll } = await joinPoll(simulation.id)
    const group = await joinGroup({ simulationId: simulation.id, user })

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: true,
      data: {
        groups: [group],
        polls: [
          {
            id: poll.id,
            slug: poll.slug,
            name: poll.name,
            mode: poll.mode,
            organisation: {
              name: poll.organisation.name,
              slug: poll.organisation.slug,
            },
          },
        ],
      },
    })

    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })

    expect(updated).toEqual({
      id: simulation.id,
      date: new Date('2024-01-01'),
      model: simulation.model,
      status: 'full_result_seen',
      situation,
      foldedSteps,
      lockedFoldedSteps: [],
      computedResults,
      createdAt: simulation.createdAt,
      updatedAt: expect.any(Date),
      userId: user.id,
    })
    expect(
      await prisma.simulation.findUnique({
        where: { id: simulation.id },
        select: { status: true },
      })
    ).toEqual({ status: 'full_result_seen' })
    expect(await findSimulationComputation(simulation.id)).not.toBeNull()
  })

  it('accepts major_questions_result_seen', async () => {
    const { completeSimulation } = setup()
    const user = await userFactory.verified().create()
    const simulation = await startedSimulation(user.id)

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
      status: 'major_questions_result_seen',
    })

    expect(result).toEqual(expect.objectContaining({ success: true }))
    expect(
      await prisma.simulation.findUnique({
        where: { id: simulation.id },
        select: { status: true },
      })
    ).toEqual({ status: 'major_questions_result_seen' })
  })

  it('returns empty groups and polls for a simulation shared with nobody', async () => {
    const { completeSimulation } = setup()
    const user = await userFactory.verified().create()
    const simulation = await startedSimulation(user.id)

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: true,
      data: { groups: [], polls: [] },
    })
  })

  it('programs the computation when the model is supported', async () => {
    const { completeSimulation, logger } = setup()
    const user = await userFactory.verified().create()
    const simulation = await startedSimulation(user.id)

    await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(await findSimulationComputation(simulation.id)).toEqual({
      simulationId: simulation.id,
      status: 'pending',
      startedAt: null,
      completedAt: null,
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    })
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('persists the model the client completed with', async () => {
    const { completeSimulation } = setup()
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withModelVersion({ publishedTag: '0.0.0' })
      .withStatus('answering_major_questions')
      .params({ userId: user.id })
      .create()

    await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
      model: 'FR-fr-9.9.9',
    })

    const persisted = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })
    if (!persisted) throw new Error('simulation should exist')
    expect(serializeModel(persisted.model)).toBe('FR-fr-9.9.9')
  })

  it.each([
    ['an outdated published version', '0.9.0'],
    ['a PR version', 'pr-42'],
  ])(
    'programs the computation when the model is %s, retrieved on demand',
    async (_, version) => {
      const { completeSimulation } = setup()
      const user = await userFactory.verified().create()
      const simulation = await simulationFactory
        .withModelRegion('FR')
        .withStatus('answering_major_questions')
        .params({ userId: user.id })
        .create()

      const result = await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        model: `FR-fr-${version}`,
      })

      expect(result).toEqual(expect.objectContaining({ success: true }))
      expect(await findSimulationComputation(simulation.id)).toEqual(
        expect.objectContaining({ status: 'pending' })
      )
    }
  )

  it('warns about an unsupported model and completes the simulation without programming a computation', async () => {
    const { completeSimulation, logger } = setup()
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withModelRegion('ZZ' as ModelRegion)
      .withStatus('answering_major_questions')
      .params({ userId: user.id })
      .create()

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
      // The client ran the same unsupported model the simulation persists.
      model: 'ZZ-fr-1.0.0',
    })

    expect(result).toEqual(expect.objectContaining({ success: true }))
    expect(logger.warn).toHaveBeenCalledWith('Unsupported model', {
      model: { region: 'ZZ', locale: 'fr', version: { publishedTag: '1.0.0' } },
    })
    expect(await findSimulationComputation(simulation.id)).toBeNull()
  })

  it('fails with computation_already_exists and rolls the answers back when a computation is already programmed', async () => {
    const { completeSimulation } = setup()
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_major_questions')
      .withPendingComputation()
      .params({ userId: user.id, date: new Date('2024-01-01') })
      .create()

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: false,
      error: new ComputationAlreadyExistsError(simulation.id),
    })

    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })

    expect(updated).toEqual(
      expect.objectContaining({
        status: simulation.status,
        situation: simulation.situation,
        foldedSteps: simulation.foldedSteps,
        computedResults: simulation.computedResults,
      })
    )
  })

  it.each([
    'not_started',
    'answering_major_questions',
    'answering_minor_questions',
  ] as const)(
    'fails with simulation_incomplete when the status cannot complete it (%s)',
    async (status) => {
      const { completeSimulation, backgroundTaskRunner } = setup()
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)

      const result = await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        status,
      })

      expect(result).toEqual({
        success: false,
        error: new SimulationIncompleteError(),
      })
      expect(backgroundTaskRunner).not.toHaveBeenCalled()

      const updated = await findSimulationById({
        id: simulation.id,
        userId: user.id,
      })
      expect(updated).toEqual(
        expect.objectContaining({
          status: 'answering_major_questions',
          situation: {},
        })
      )
      expect(await findSimulationComputation(simulation.id)).toBeNull()
    }
  )

  it('fails with zero_footprint when the carbon footprint is zero as it is a sign of a bigger issue', async () => {
    const { completeSimulation, backgroundTaskRunner } = setup()
    const user = await userFactory.verified().create()
    const simulation = await startedSimulation(user.id)

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
      computedResults: zeroedComputedResults,
    })

    expect(result).toEqual({
      success: false,
      error: new ZeroFootprintError(),
    })
    expect(backgroundTaskRunner).not.toHaveBeenCalled()

    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })
    expect(updated).toEqual(
      expect.objectContaining({
        status: 'answering_major_questions',
        situation: {},
      })
    )
    expect(await findSimulationComputation(simulation.id)).toBeNull()
  })

  it('fails with simulation_not_found for an unknown simulation', async () => {
    const { completeSimulation } = setup()
    const user = await userFactory.verified().create()

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: '00000000-0000-0000-0000-000000000000',
      ...payload,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationNotFoundError(),
    })
  })

  it('fails with simulation_invalid_model for a model string that cannot be parsed', async () => {
    const { completeSimulation } = setup()
    const user = await userFactory.verified().create()
    const simulation = await startedSimulation(user.id)

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
      model: 'not-a-model',
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationInvalidModelStringError('not-a-model'),
    })
    // The completion refused to write: the persisted model is untouched.
    const persisted = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })
    if (!persisted) throw new Error('simulation should exist')
    expect(serializeModel(persisted.model)).toBe(
      serializeModel(simulation.model)
    )
  })

  it('fails with simulation_not_found for a simulation owned by another user', async () => {
    const { completeSimulation } = setup()
    const [user, other] = await Promise.all([
      userFactory.verified().create(),
      userFactory.verified().create(),
    ])
    const simulation = await startedSimulation(other.id)

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationNotFoundError(),
    })

    const updated = await findSimulationById({
      id: simulation.id,
      userId: other.id,
    })
    expect(updated).toEqual(
      expect.objectContaining({
        status: 'answering_major_questions',
        situation: {},
      })
    )
    expect(await findSimulationComputation(simulation.id)).toBeNull()
  })

  it('refuses to complete an already completed simulation', async () => {
    const { completeSimulation, backgroundTaskRunner } = setup()
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()

    const result = await completeSimulation({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationCompletedError(),
    })
    expect(backgroundTaskRunner).not.toHaveBeenCalled()

    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })
    expect(updated).toEqual(expect.objectContaining({ situation: {} }))
    expect(await findSimulationComputation(simulation.id)).toBeNull()
  })

  describe('side effects', () => {
    it('updates the contact with the footprint of the simulation it just completed', async () => {
      const { completeSimulation, addOrUpdateContact, settleBackground } =
        setup()
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(addOrUpdateContact).toHaveBeenCalledWith({
        email: user.email,
        attributes: expect.objectContaining({
          [Attributes.USER_ID]: user.id,
          [Attributes.LAST_SIMULATION_DATE]: new Date(
            '2024-01-01'
          ).toISOString(),
          [Attributes.LANGUAGE]: 'fr',
          [Attributes.LAST_SIMULATION_BILAN_FOOTPRINT]: '1',
        }),
      })
    })

    it('enqueues a poll stats recomputation for every poll the simulation is in', async () => {
      const { completeSimulation, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)
      const { poll: first } = await joinPoll(simulation.id)
      const { poll: second } = await joinPoll(simulation.id)

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(await getPollStatsComputationStatus(first.id)).toEqual(
        expect.objectContaining({ status: 'pending' })
      )
      expect(await getPollStatsComputationStatus(second.id)).toEqual(
        expect.objectContaining({ status: 'pending' })
      )
    })

    it('does not enqueue a poll stats recomputation without a poll', async () => {
      const { completeSimulation, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(await prisma.pollStatsComputation.count()).toBe(0)
    })

    it('sends the poll joined email for the poll the user most recently joined', async () => {
      const { completeSimulation, sendEmail, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)
      await joinPoll(simulation.id)
      const { poll } = await joinPoll(simulation.id)

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(sendEmail).toHaveBeenCalledTimes(1)
      expect(sendEmail).toHaveBeenCalledWith({
        email: user.email,
        templateId: TemplateIds.fr.ORGANISATION_JOINED,
        params: expect.objectContaining({
          ORGANISATION_NAME: poll.organisation.name,
          DETAILED_VIEW_URL: expect.stringContaining(
            `${origin}/organisations/${poll.organisation.slug}/campagnes/${poll.slug}`
          ),
          SIMULATION_URL: expect.stringContaining(`sid=${simulation.id}`),
        }),
      })
    })

    it('sends the poll joined email in the language of the request', async () => {
      const { completeSimulation, sendEmail, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)
      await joinPoll(simulation.id)

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        locale: 'en',
      })
      await settleBackground()

      expect(sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          templateId: TemplateIds.en.ORGANISATION_JOINED,
        })
      )
    })

    it('sends the group created email when the user is administrator of the group', async () => {
      const { completeSimulation, sendEmail, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)
      const group = await joinGroup({
        simulationId: simulation.id,
        user,
        administratorId: user.id,
      })

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(sendEmail).toHaveBeenCalledWith({
        email: user.email,
        templateId: TemplateIds.fr.GROUP_CREATED,
        params: expect.objectContaining({
          GROUP_NAME: group.name,
          NAME: user.name,
          GROUP_URL: expect.stringContaining(`groupId=${group.id}`),
          SHARE_URL: expect.stringContaining(`groupId=${group.id}`),
        }),
      })
    })

    it('sends the group joined email when the user is participant of the group', async () => {
      const { completeSimulation, sendEmail, settleBackground } = setup()
      const [user, administrator] = await Promise.all([
        userFactory.verified().create(),
        userFactory.create(),
      ])
      const simulation = await startedSimulation(user.id)
      await joinGroup({
        simulationId: simulation.id,
        user,
        administratorId: administrator.id,
      })

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          email: user.email,
          templateId: TemplateIds.fr.GROUP_JOINED,
        })
      )
    })

    it('sends the poll email only when the simulation belongs to both a poll and a group', async () => {
      const { completeSimulation, sendEmail, settleBackground } = setup()
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)
      await joinPoll(simulation.id)
      await joinGroup({ simulationId: simulation.id, user })

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(sendEmail).toHaveBeenCalledTimes(1)
      expect(sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          templateId: TemplateIds.fr.ORGANISATION_JOINED,
        })
      )
    })

    it('does not send emails to an anonymous user and does not try to add the contact', async () => {
      const {
        completeSimulation,
        addOrUpdateContact,
        sendEmail,
        settleBackground,
      } = setup()
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)
      await joinPoll(simulation.id)

      const result = await completeSimulation({
        userSession: { id: user.id, isAuth: false },
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(result).toEqual(expect.objectContaining({ success: true }))
      expect(addOrUpdateContact).not.toHaveBeenCalled()
      expect(sendEmail).not.toHaveBeenCalled()
    })

    it('reports a rejected side effect without failing the completion', async () => {
      const {
        completeSimulation,
        addOrUpdateContact,
        logger,
        settleBackground,
      } = setup()
      const error = new Error('brevo is down')
      addOrUpdateContact.mockRejectedValue(error)
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)

      const result = await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(result).toEqual(expect.objectContaining({ success: true }))
      expect(logger.error).toHaveBeenCalledWith(error)
      // The decorator binds the params that name the operation, and the scope
      // with them.
      expect(logger.child).toHaveBeenCalledWith({
        simulationId: simulation.id,
        model: payload.model,
        scope: 'core.service.completeSimulation',
      })
    })

    it('reports a failed email without failing the completion', async () => {
      const { completeSimulation, sendEmail, logger, settleBackground } =
        setup()
      const error = new EmailRequestError()
      sendEmail.mockResolvedValue({ success: false, error })
      const user = await userFactory.verified().create()
      const simulation = await startedSimulation(user.id)
      await joinPoll(simulation.id)

      const result = await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
      })
      await settleBackground()

      expect(result).toEqual(expect.objectContaining({ success: true }))
      expect(logger.error).toHaveBeenCalledWith(error)
    })
  })

  describe('when completing minor questions', () => {
    it('persists the full answers, computed results and full_result_seen status', async () => {
      const { completeSimulation } = setup()
      const user = await userFactory.verified().create()
      const simulation = await minorInProgressSimulation(user.id)

      const result = await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        status: 'full_result_seen',
      })

      expect(result).toEqual({
        success: true,
        data: { groups: [], polls: [] },
      })
      expect(
        await findSimulationById({ id: simulation.id, userId: user.id })
      ).toEqual({
        id: simulation.id,
        date: new Date('2024-01-01'),
        model: simulation.model,
        status: 'full_result_seen',
        situation,
        foldedSteps,
        lockedFoldedSteps: [],
        computedResults,
        createdAt: simulation.createdAt,
        updatedAt: expect.any(Date),
        userId: user.id,
      })
    })

    it('resets an existing computation to pending without deleting prior rule evaluations', async () => {
      const { completeSimulation } = setup()
      const user = await userFactory.verified().create()
      const simulation = await simulationFactory
        .withModelRegion('FR')
        .withStatus('answering_minor_questions')
        .withCompletedComputation()
        .params({ userId: user.id, date: new Date('2024-01-01') })
        .create()
      await evaluateSimulationWith(
        simulation,
        footprintModel({ carbone: { bilan: 8000 } })
      )

      const result = await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        status: 'full_result_seen',
      })

      expect(result).toEqual(expect.objectContaining({ success: true }))
      expect(await findSimulationComputation(simulation.id)).toMatchObject({
        status: 'pending',
        startedAt: null,
        completedAt: null,
      })
      expect(
        await findPublicRuleEvaluationsBySimulation(simulation.id)
      ).toEqual([expect.objectContaining({ name: 'bilan', value: 8000 })])
    })

    it('creates a pending computation when none existed before', async () => {
      const { completeSimulation } = setup()
      const user = await userFactory.verified().create()
      const simulation = await minorInProgressSimulation(user.id)

      const result = await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        status: 'full_result_seen',
      })

      expect(result).toEqual(expect.objectContaining({ success: true }))
      expect(await findSimulationComputation(simulation.id)).toMatchObject({
        status: 'pending',
      })
    })

    it('re-enqueues poll stats computation for every poll the simulation belongs to', async () => {
      const { completeSimulation } = setup()
      const user = await userFactory.verified().create()
      const simulation = await minorInProgressSimulation(user.id)
      const { poll } = await joinPoll(simulation.id)

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        status: 'full_result_seen',
      })

      expect(await getPollStatsComputationStatus(poll.id)).toMatchObject({
        status: 'pending',
      })
    })

    it('updates the Brevo contact without resending group or poll emails', async () => {
      const {
        completeSimulation,
        addOrUpdateContact,
        sendEmail,
        settleBackground,
      } = setup()
      const user = await userFactory.verified().create()
      const simulation = await minorInProgressSimulation(user.id)
      await joinPoll(simulation.id)
      await joinGroup({ simulationId: simulation.id, user })

      await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        status: 'full_result_seen',
      })
      await settleBackground()

      expect(addOrUpdateContact).toHaveBeenCalledWith({
        email: user.email,
        attributes: expect.objectContaining({
          [Attributes.USER_ID]: user.id,
          [Attributes.LAST_SIMULATION_DATE]: simulation.date.toISOString(),
        }),
      })
      expect(sendEmail).not.toHaveBeenCalled()
    })

    it('rejects a minor completion whose payload status is not full_result_seen and leaves the simulation unchanged', async () => {
      const { completeSimulation } = setup()
      const user = await userFactory.verified().create()
      const simulation = await minorInProgressSimulation(user.id)

      const result = await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        status: 'major_questions_result_seen',
      })

      expect(result).toEqual({
        success: false,
        error: new SimulationIncompleteError(),
      })
      expect(
        await findSimulationById({ id: simulation.id, userId: user.id })
      ).toEqual(simulation)
    })

    it('rejects a simulation in major_questions_result_seen with simulation_completed and leaves it unchanged', async () => {
      const { completeSimulation } = setup()
      const user = await userFactory.verified().create()
      const simulation = await simulationFactory
        .withModelRegion('FR')
        .withStatus('major_questions_result_seen')
        .params({ userId: user.id })
        .create()

      const result = await completeSimulation({
        userSession: authenticated(user),
        simulationId: simulation.id,
        ...payload,
        status: 'full_result_seen',
      })

      expect(result).toEqual({
        success: false,
        error: new SimulationCompletedError(),
      })
      expect(
        await findSimulationById({ id: simulation.id, userId: user.id })
      ).toEqual(simulation)
    })
  })
})

const origin = 'https://nosgestesclimat.fr'

/**
 * Builds the service with spied dependencies. `backgroundTaskRunner` keeps the
 * scheduled tasks so `settleBackground` can await them.
 */
const setup = () => {
  const logger = createTestLogger()
  const addOrUpdateContact = vi.fn().mockResolvedValue(success())
  const sendEmail = vi.fn().mockResolvedValue(success())
  const backgroundTasks: Promise<void>[] = []
  const backgroundTaskRunner = vi.fn((task: () => Promise<void>) => {
    backgroundTasks.push(task())
  })

  return {
    logger,
    addOrUpdateContact,
    sendEmail,
    backgroundTaskRunner,
    completeSimulation: createCompleteSimulation({
      logger,
      addOrUpdateContact,
      sendEmail,
      origin,
      backgroundTaskRunner,
    }),
    settleBackground: () => Promise.all(backgroundTasks),
  }
}

const authenticated = (user: { id: string; email: string }): AppUser => ({
  id: user.id,
  email: user.email,
  isAuth: true,
})

const startedSimulation = (userId: string) =>
  simulationFactory
    .withModelRegion('FR')
    .withStatus('answering_major_questions')
    .params({ userId, date: new Date('2024-01-01') })
    .create()

const minorInProgressSimulation = (userId: string) =>
  simulationFactory
    .withModelRegion('FR')
    .withStatus('answering_minor_questions')
    .params({ userId, date: new Date('2024-01-01') })
    .create()

const joinPoll = async (simulationId: string) => {
  const poll = await pollFactory.create()
  await prisma.simulationPoll.create({
    data: { pollId: poll.id, simulationId },
  })
  return { poll }
}

const joinGroup = async ({
  simulationId,
  user,
  administratorId,
}: {
  simulationId: string
  user: { id: string }
  administratorId?: string
}) => {
  const group = await (
    administratorId
      ? groupFactory.withAdministrator(administratorId)
      : groupFactory
  ).create()
  await prisma.groupParticipant.create({
    data: { userId: user.id, simulationId, groupId: group.id },
  })
  return group
}

const computedResults: ComputedResults = {
  carbone: {
    bilan: 1000,
    categories: {
      alimentation: 300,
      transport: 400,
      logement: 200,
      divers: 50,
      'services sociétaux': 50,
    },
    subcategories: {},
  },
  eau: {
    bilan: 500,
    categories: {
      alimentation: 150,
      transport: 200,
      logement: 100,
      divers: 25,
      'services sociétaux': 25,
    },
    subcategories: {},
  },
}

const zeroedComputedResults: ComputedResults = {
  ...computedResults,
  carbone: { ...computedResults.carbone, bilan: 0 },
}

const situation = {
  'transport . voiture . km': 12000,
} as unknown as Record<DottedName, number>
const foldedSteps = ['transport . voiture . km'] as DottedName[]

const payload = {
  model: `FR-fr-${CURRENT_MODEL_VERSION}`,
  situation,
  foldedSteps,
  status: 'full_result_seen',
  computedResults,
  locale: 'fr',
} satisfies Omit<
  Parameters<ReturnType<typeof createCompleteSimulation>>[0],
  'simulationId' | 'userSession'
>
