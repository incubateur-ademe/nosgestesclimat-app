import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { failure, success } from '../../../../lib/result.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { ActionAssessmentPublicodesError } from '../../../actions/errors/action-assessment.error.ts'
import { actionFactory } from '../../../actions/factories/action.factory.ts'
import {
  createActionAssessments,
  findActionAssessmentsBySimulation,
} from '../../../actions/repositories/action-assessments.repository.ts'
import { serializeModel } from '../../../models/helpers/model-versions.ts'
import { upsertRules } from '../../../models/repositories/rules.repository.ts'
import type { Rule } from '../../../models/types/rule.ts'
import { PublicRulesEvaluationError } from '../../../simulations/errors/simulations.error.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import { createRuleEvaluations } from '../../../simulations/repository/rule-evaluations.repository.ts'
import { SimulationComputationFailedError } from '../../errors/simulation-computation.error.ts'
import {
  createTestEngine,
  METRIC_RULE,
} from '../../factories/engine.factory.ts'
import { findSimulationComputation } from '../../repositories/simulation-computations.repository.ts'
import {
  createProcessNextPendingComputation,
  type AssessActions,
  type EvaluateSimulation,
  type ResolvePublicRules,
} from '../process-next-pending-computation.service.ts'

const assessActions = vi.fn<AssessActions>()
const evaluateSimulation = vi.fn<EvaluateSimulation>()
const resolvePublicRules = vi.fn<ResolvePublicRules>()

const processNextPendingComputation = createProcessNextPendingComputation({
  assessActions,
  evaluateSimulation,
  resolvePublicRules,
})

/**
 * Stands for any write `assessActions` makes through its session. The action
 * is created beforehand: PGlite has a single connection, so a query outside
 * the open transaction would hang.
 */
const fakeActionsAssessing = async (): Promise<AssessActions> => {
  const action = await actionFactory.published().create()
  return async (_engine, simulationId, { session }) => {
    await createActionAssessments(
      [{ simulationId, actionId: action.id, applicable: true, impact: 1 }],
      { session }
    )
    return success()
  }
}

describe('processNextPendingComputation', () => {
  const engine = createTestEngine({})
  const getEngine = () => engine

  beforeEach(() => {
    assessActions.mockResolvedValue(success())
    evaluateSimulation.mockResolvedValue(success())
    resolvePublicRules.mockResolvedValue([])
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    assessActions.mockReset()
    evaluateSimulation.mockReset()
    resolvePublicRules.mockReset()
    await emptyDatabase(prisma)
  })

  it('returns success(false) when no job is pending', async () => {
    const result = await processNextPendingComputation(getEngine)

    expect(result).toEqual(success(false))
    expect(assessActions).not.toHaveBeenCalled()
    expect(evaluateSimulation).not.toHaveBeenCalled()
  })

  it('evaluates the claimed simulation in its situation, commits the writes and marks its job completed', async () => {
    const situatedEngine = createTestEngine({
      transport: null,
      'transport . voiture': null,
      'transport . voiture . km': { question: 'Combien ?', unité: 'km' },
    })
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withPendingComputation()
      .params({ situation: { 'transport . voiture . km': 12000 } })
      .create()

    assessActions.mockImplementation(await fakeActionsAssessing())
    let evaluatedKm: unknown
    evaluateSimulation.mockImplementation((evaluatedEngine) => {
      evaluatedKm = evaluatedEngine.evaluate(
        'transport . voiture . km'
      ).nodeValue
      return Promise.resolve(success())
    })

    const result = await processNextPendingComputation(() => situatedEngine)

    expect(result).toEqual(success(true))
    expect(assessActions).toHaveBeenCalledExactlyOnceWith(
      situatedEngine,
      simulation.id,
      { session: expect.anything() }
    )
    expect(evaluateSimulation).toHaveBeenCalledExactlyOnceWith(
      situatedEngine,
      simulation.id,
      [],
      { session: expect.anything() }
    )
    expect(evaluatedKm).toBe(12000)

    expect(await findActionAssessmentsBySimulation(simulation.id)).toHaveLength(
      1
    )
    const computation = await findSimulationComputation(simulation.id)
    expect(computation!.status).toBe('completed')
    expect(computation!.completedAt).not.toBeNull()
  })

  // The worker reports the failure: only the assessment knows what failed.
  it('marks the job failed without evaluating the simulation when the actions cannot be assessed', async () => {
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withPendingComputation()
      .create()
    const assessmentError = new ActionAssessmentPublicodesError({
      message: 'No actions found in database. Cannot assess actions.',
    })
    assessActions.mockResolvedValue(failure(assessmentError))

    const result = await processNextPendingComputation(getEngine)

    expect(result).toEqual(
      failure(expect.any(SimulationComputationFailedError))
    )
    expect(result).toMatchObject({
      error: {
        simulationId: simulation.id,
        model: serializeModel(simulation.model),
        cause: assessmentError,
      },
    })
    expect(evaluateSimulation).not.toHaveBeenCalled()
    const computation = await findSimulationComputation(simulation.id)
    expect(computation!.status).toBe('failed')
  })

  it('rolls back the action assessments and marks the job failed when the evaluation throws', async () => {
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withPendingComputation()
      .create()

    assessActions.mockImplementation(await fakeActionsAssessing())
    evaluateSimulation.mockRejectedValue(new Error('Engine evaluation failed'))

    const result = await processNextPendingComputation(getEngine)

    expect(result.success).toBe(false)
    if (result.success) {
      throw new Error('Expected processNextPendingComputation to fail')
    }
    expect(result.error).toBeInstanceOf(SimulationComputationFailedError)
    // The worker logs the failure with the simulation and its model.
    expect(result.error).toMatchObject({
      simulationId: simulation.id,
      model: serializeModel(simulation.model),
    })

    expect(await findActionAssessmentsBySimulation(simulation.id)).toHaveLength(
      0
    )
    const computation = await findSimulationComputation(simulation.id)
    expect(computation!.status).toBe('failed')
  })

  it('rolls back the action assessments, marks the job failed and fails with the public rules that cannot be evaluated', async () => {
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withPendingComputation()
      .create()

    assessActions.mockImplementation(await fakeActionsAssessing())
    const evaluationError = new PublicRulesEvaluationError(1)
    evaluateSimulation.mockResolvedValue(failure(evaluationError))

    const result = await processNextPendingComputation(getEngine)

    // The cause counts the rules, each reported by `evaluateSimulation`.
    expect(result).toEqual(
      failure(expect.any(SimulationComputationFailedError))
    )
    expect(result).toMatchObject({
      error: {
        simulationId: simulation.id,
        model: serializeModel(simulation.model),
        cause: evaluationError,
      },
    })

    expect(await findActionAssessmentsBySimulation(simulation.id)).toHaveLength(
      0
    )
    const computation = await findSimulationComputation(simulation.id)
    expect(computation!.status).toBe('failed')
  })

  it('reprocesses a reclaimed stale job without a duplicate-key failure', async () => {
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withStaleProcessingComputation()
      .create()

    assessActions.mockImplementation(await fakeActionsAssessing())

    const result = await processNextPendingComputation(getEngine)

    expect(result).toEqual(success(true))
    expect(await findActionAssessmentsBySimulation(simulation.id)).toHaveLength(
      1
    )
    const computation = await findSimulationComputation(simulation.id)
    expect(computation!.status).toBe('completed')
    expect(computation!.completedAt).not.toBeNull()
  })

  describe('with public rules', () => {
    it('evaluates the simulation with the public rules resolved for its model', async () => {
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .withPendingComputation()
        .create()
      const publicRules: Rule[] = [
        {
          id: 1,
          name: 'footprint . transport',
          public: true,
          appliesToWaterMetric: false,
        },
      ]
      resolvePublicRules.mockResolvedValue(publicRules)

      await processNextPendingComputation(getEngine)

      expect(resolvePublicRules).toHaveBeenCalledExactlyOnceWith(
        engine,
        simulation.model
      )
      expect(evaluateSimulation).toHaveBeenCalledExactlyOnceWith(
        engine,
        simulation.id,
        publicRules,
        { session: expect.anything() }
      )
    })

    // The rules are resolved once per model and cached: had they been stored
    // within a rolled back job, the next jobs of the model would reference
    // rules that do not exist.
    it('keeps the rules resolved for a failed job usable by the next ones', async () => {
      await Promise.all(
        [1, 2].map(() =>
          simulationFactory
            .withStatus('full_result_seen')
            .withPendingComputation()
            .create()
        )
      )

      // Stands for the resolver: it stores the rules on its first call, with
      // no session, and caches them for the next ones.
      let resolvedRules: Rule[] | undefined
      resolvePublicRules.mockImplementation(async () => {
        resolvedRules ??= await upsertRules([
          {
            name: 'footprint . transport',
            public: true,
            title: null,
            description: null,
            appliesToWaterMetric: false,
          },
        ])
        return resolvedRules
      })
      evaluateSimulation
        .mockRejectedValueOnce(new Error('Engine evaluation failed'))
        .mockImplementationOnce(
          async (_engine, simulationId, publicRules, { session }) => {
            await createRuleEvaluations(
              publicRules.map((rule) => ({
                simulationId,
                createdAt: new Date(),
                name: rule.name,
                metric: null,
                applicable: true,
                value: 1,
                missingVariables: [],
              })),
              publicRules,
              { session }
            )
            return success()
          }
        )

      const failed = await processNextPendingComputation(getEngine)
      // Its evaluations reference the rules resolved for the failed job: the
      // job would fail had they been rolled back.
      const processed = await processNextPendingComputation(getEngine)

      expect(failed.success).toBe(false)
      expect(processed).toEqual(success(true))
    })
  })

  // `setSituation` resets the cache too: only a reset after the evaluation
  // drops what it cached.
  describe('resets the engine cache once evaluated', () => {
    it('after a processed job', async () => {
      await simulationFactory
        .withStatus('full_result_seen')
        .withPendingComputation()
        .create()
      const resetCache = vi.spyOn(engine, 'resetCache')

      await processNextPendingComputation(getEngine)

      expect(resetCache.mock.invocationCallOrder.at(-1)).toBeGreaterThan(
        evaluateSimulation.mock.invocationCallOrder[0]
      )
    })

    it('after a failed job', async () => {
      await simulationFactory
        .withStatus('full_result_seen')
        .withPendingComputation()
        .create()
      evaluateSimulation.mockRejectedValue(
        new Error('Engine evaluation failed')
      )
      const resetCache = vi.spyOn(engine, 'resetCache')

      await processNextPendingComputation(getEngine)

      expect(resetCache.mock.invocationCallOrder.at(-1)).toBeGreaterThan(
        evaluateSimulation.mock.invocationCallOrder[0]
      )
    })
  })

  it('atomically replaces existing rule evaluations and action assessments on recomputation without touching user action choices', async () => {
    const { createAssessActions } =
      await import('../../../actions/services/assess-actions.service.ts')
    const { createEvaluateSimulation } =
      await import('../../../simulations/services/evaluate-simulation.service.ts')
    const { findPublicRuleEvaluationsBySimulation } =
      await import('../../../simulations/repository/rule-evaluations.repository.ts')
    const { upsertPendingSimulationComputation } =
      await import('../../repositories/simulation-computations.repository.ts')
    const { createTestLogger } =
      await import('../../../../test-utils/logger.ts')
    const { userFactory } =
      await import('../../../users/factories/user.factory.ts')

    const logger = createTestLogger()
    const ruleId = '11111111-1111-4111-8111-111111111111'
    const user = await userFactory.create()
    const action = await actionFactory.params({ ruleId }).published().create()
    await prisma.actionChoice.create({
      data: { userId: user.id, actionId: action.id, type: 'committed' },
    })

    const simulation = await simulationFactory
      .withStatus('major_questions_result_seen')
      .withPendingComputation()
      .params({
        userId: user.id,
        situation: { 'minor . answer': 10 } as never,
      })
      .create()

    const publicRules = await upsertRules([
      {
        name: 'footprint . total',
        public: true,
        appliesToWaterMetric: false,
        title: null,
        description: null,
      },
    ])
    const recomputationEngine = createTestEngine({
      ...METRIC_RULE,
      minor: {},
      'minor . answer': { question: '?', 'par défaut': 10 },
      footprint: {},
      'footprint . total': { public: 'oui', valeur: 'minor . answer * 2' },
      action: {},
      'action . demo': {
        valeur: 'minor . answer * 3',
        unité: 'kgCO2e',
        meta: { id: ruleId },
      },
    })
    const worker = createProcessNextPendingComputation({
      assessActions: createAssessActions({ logger }),
      evaluateSimulation: createEvaluateSimulation({ logger }),
      resolvePublicRules: vi.fn().mockResolvedValue(publicRules),
    })

    expect(await worker(() => recomputationEngine)).toEqual(success(true))
    expect(await findPublicRuleEvaluationsBySimulation(simulation.id)).toEqual([
      expect.objectContaining({ name: 'footprint . total', value: 20 }),
    ])
    expect(await findActionAssessmentsBySimulation(simulation.id)).toEqual([
      expect.objectContaining({ actionId: action.id, impact: 30 }),
    ])

    await prisma.simulation.update({
      where: { id: simulation.id },
      data: {
        status: 'full_result_seen',
        situation: { 'minor . answer': 50 },
      },
    })
    await upsertPendingSimulationComputation(simulation.id)

    expect(await worker(() => recomputationEngine)).toEqual(success(true))
    expect(await findPublicRuleEvaluationsBySimulation(simulation.id)).toEqual([
      expect.objectContaining({ name: 'footprint . total', value: 100 }),
    ])
    expect(await findActionAssessmentsBySimulation(simulation.id)).toEqual([
      expect.objectContaining({ actionId: action.id, impact: 150 }),
    ])
    expect(
      await prisma.actionChoice.findUnique({
        where: { userId_actionId: { userId: user.id, actionId: action.id } },
      })
    ).toMatchObject({ type: 'committed' })
  })
})
