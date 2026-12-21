import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { success } from '../../../../lib/result.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import type { AppUser } from '../../../auth/types/user-session.ts'
import { Attributes } from '../../../emails/email.constant.ts'
import { groupFactory } from '../../../groups/factories/group.factory.ts'
import {
  CURRENT_MODEL_VERSION,
  serializeModel,
} from '../../../models/helpers/model-versions.ts'
import { upsertRules } from '../../../models/repositories/rules.repository.ts'
import { pollFactory } from '../../../polls/factories/poll.factory.ts'
import { getPollStatsComputationStatus } from '../../../polls/stats/repositories/poll-stats-computations.repository.ts'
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
import {
  createRuleEvaluations,
  findPublicRuleEvaluationsBySimulation,
} from '../../repository/rule-evaluations.repository.ts'
import { findSimulationById } from '../../repository/simulation.repository.ts'
import type { ComputedResults } from '../../validators/computed-results.schema.ts'
import { createCompleteMinorQuestions } from '../complete-minor-questions.service.ts'

describe('completeMinorQuestions', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('persists full answers, resets computation to pending without deleting rule evaluations, re-enqueues poll stats, and updates Brevo', async () => {
    const { completeMinorQuestions, addOrUpdateContact } = setup()
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_minor_questions')
      .withCompletedComputation()
      .params({
        userId: user.id,
        date: new Date('2024-01-01'),
      })
      .create()

    const [rule] = await upsertRules([
      {
        name: 'bilan',
        public: true,
        appliesToWaterMetric: false,
        title: null,
        description: null,
      },
    ])
    await createRuleEvaluations(
      [
        {
          simulationId: simulation.id,
          createdAt: new Date(),
          name: rule.name,
          metric: null,
          applicable: true,
          value: 8000,
          missingVariables: [],
        },
      ],
      [rule]
    )

    const poll = await pollFactory.create()
    await prisma.simulationPoll.create({
      data: { pollId: poll.id, simulationId: simulation.id },
    })
    const group = await groupFactory.create()
    await prisma.groupParticipant.create({
      data: { userId: user.id, simulationId: simulation.id, groupId: group.id },
    })

    const result = await completeMinorQuestions({
      userSession: authenticated(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: true,
      data: {
        groups: [expect.objectContaining({ id: group.id })],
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
    expect(updated).toMatchObject({
      status: 'full_result_seen',
      situation,
      foldedSteps,
      computedResults,
    })

    const computation = await findSimulationComputation(simulation.id)
    expect(computation).toMatchObject({
      status: 'pending',
      startedAt: null,
      completedAt: null,
    })

    expect(
      await findPublicRuleEvaluationsBySimulation(simulation.id)
    ).toHaveLength(1)

    expect(await getPollStatsComputationStatus(poll.id)).toMatchObject({
      status: 'pending',
    })

    expect(addOrUpdateContact).toHaveBeenCalledWith({
      email: user.email,
      attributes: expect.objectContaining({
        [Attributes.USER_ID]: user.id,
        [Attributes.LAST_SIMULATION_DATE]: simulation.date.toISOString(),
      }),
    })
  })

  it('creates a pending computation row when none existed before (e.g. migrated simulation)', async () => {
    const { completeMinorQuestions } = setup()
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_minor_questions')
      .params({ userId: user.id })
      .create()

    const result = await completeMinorQuestions({
      userSession: unverified(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(result.success).toBe(true)
    const computation = await findSimulationComputation(simulation.id)
    expect(computation?.status).toBe('pending')
  })

  it('does not update Brevo for unverified users', async () => {
    const { completeMinorQuestions, addOrUpdateContact } = setup()
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_minor_questions')
      .params({ userId: user.id })
      .create()

    await completeMinorQuestions({
      userSession: unverified(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(addOrUpdateContact).not.toHaveBeenCalled()
  })

  it('rejects an already full_result_seen simulation', async () => {
    const { completeMinorQuestions } = setup()
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()

    const result = await completeMinorQuestions({
      userSession: unverified(user),
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationCompletedError(),
    })
  })

  it.each([
    'not_started',
    'answering_major_questions',
    'major_questions_result_seen',
  ] as const)(
    'rejects a simulation not in answering_minor_questions (%s)',
    async (status) => {
      const { completeMinorQuestions } = setup()
      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus(status)
        .params({ userId: user.id })
        .create()

      const result = await completeMinorQuestions({
        userSession: unverified(user),
        simulationId: simulation.id,
        ...payload,
      })

      expect(result).toEqual({
        success: false,
        error: new SimulationIncompleteError(),
      })
    }
  )

  it('rejects a non-full_result_seen payload status', async () => {
    const { completeMinorQuestions } = setup()
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withStatus('answering_minor_questions')
      .params({ userId: user.id })
      .create()

    const result = await completeMinorQuestions({
      userSession: unverified(user),
      simulationId: simulation.id,
      ...payload,
      status: 'major_questions_result_seen',
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationIncompleteError(),
    })
  })

  it('rejects a zero carbon footprint, an invalid model, or an unknown simulation', async () => {
    const { completeMinorQuestions } = setup()
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withStatus('answering_minor_questions')
      .params({ userId: user.id })
      .create()

    expect(
      await completeMinorQuestions({
        userSession: unverified(user),
        simulationId: simulation.id,
        ...payload,
        computedResults: {
          ...computedResults,
          carbone: { ...computedResults.carbone, bilan: 0 },
        },
      })
    ).toEqual({ success: false, error: new ZeroFootprintError() })

    expect(
      await completeMinorQuestions({
        userSession: unverified(user),
        simulationId: simulation.id,
        ...payload,
        model: 'invalid-model',
      })
    ).toEqual({
      success: false,
      error: new SimulationInvalidModelStringError('invalid-model'),
    })

    expect(
      await completeMinorQuestions({
        userSession: unverified(user),
        simulationId: '00000000-0000-0000-0000-000000000000',
        ...payload,
      })
    ).toEqual({ success: false, error: new SimulationNotFoundError() })
  })
})

const setup = () => {
  const logger = createTestLogger()
  const addOrUpdateContact = vi.fn().mockResolvedValue(success())
  const completeMinorQuestions = createCompleteMinorQuestions({
    logger,
    addOrUpdateContact,
    backgroundTaskRunner: (task) => {
      void task()
    },
  })
  return { completeMinorQuestions, addOrUpdateContact, logger }
}

const authenticated = (user: { id: string; email: string }): AppUser => ({
  id: user.id,
  email: user.email,
  isAuth: true,
})

const unverified = (user: { id: string }): AppUser => ({
  id: user.id,
  isAuth: false,
})

const situation = {
  'transport . voiture . km': 12000,
  'alimentation . boisson . chaude': 3,
} as unknown as Record<DottedName, number>

const foldedSteps = [
  'transport . voiture . km',
  'alimentation . boisson . chaude',
] as DottedName[]

const computedResults: ComputedResults = {
  carbone: {
    bilan: 9200,
    categories: {
      transport: 2500,
      alimentation: 2200,
      logement: 2000,
      divers: 1000,
      'services sociétaux': 1500,
    },
    subcategories: {},
  },
  eau: {
    bilan: 2000,
    categories: {
      transport: 200,
      alimentation: 1200,
      logement: 300,
      divers: 200,
      'services sociétaux': 100,
    },
    subcategories: {},
  },
}

const payload = {
  status: 'full_result_seen' as const,
  model: serializeModel({
    region: 'FR',
    locale: 'fr',
    version: { publishedTag: CURRENT_MODEL_VERSION },
  }),
  situation,
  foldedSteps,
  computedResults,
  locale: 'fr' as const,
}
