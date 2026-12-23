import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { failure, success } from '../../../../lib/result.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { serializeModel } from '../../../models/helpers/model-versions.ts'
import { upsertRules } from '../../../models/repositories/rules.repository.ts'
import type { Rule } from '../../../models/types/rule.ts'
import { PublicRulesEvaluationError } from '../../../simulations/errors/simulations.error.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import {
  createRuleEvaluations,
  findPublicRuleEvaluationsBySimulation,
} from '../../../simulations/repository/rule-evaluations.repository.ts'
import { SimulationComputationFailedError } from '../../errors/simulation-computation.error.ts'
import { createTestEngine } from '../../factories/engine.factory.ts'
import { findSimulationComputation } from '../../repositories/simulation-computations.repository.ts'
import {
  createProcessNextPendingComputation,
  type EvaluateSimulation,
  type ResolvePublicRules,
} from '../process-next-pending-computation.service.ts'

const evaluateSimulation = vi.fn<EvaluateSimulation>()
const resolvePublicRules = vi.fn<ResolvePublicRules>()

const processNextPendingComputation = createProcessNextPendingComputation({
  evaluateSimulation,
  resolvePublicRules,
})

/**
 * Stands for `evaluateSimulation` storing the evaluation of an action rule,
 * then ending with `outcome`. The rule is stored beforehand, as the resolver
 * does: PGlite has a single connection, so a query outside the open
 * transaction would hang.
 */
const fakeActionRuleEvaluation = async (
  outcome: () => ReturnType<EvaluateSimulation> = () =>
    Promise.resolve(success())
): Promise<EvaluateSimulation> => {
  const actionRules = await upsertRules([
    {
      name: 'actions . transport . voiture . covoiturage',
      public: true,
      title: null,
      description: null,
      appliesToWaterMetric: false,
    },
  ])
  return async (_engine, simulationId, _publicRules, { session }) => {
    await createRuleEvaluations(
      actionRules.map((rule) => ({
        simulationId,
        createdAt: new Date(),
        name: rule.name,
        metric: null,
        applicable: true,
        value: 1,
        missingVariables: [],
      })),
      actionRules,
      { session }
    )
    return outcome()
  }
}

describe('processNextPendingComputation', () => {
  const engine = createTestEngine({})
  const getEngine = () => engine

  beforeEach(() => {
    evaluateSimulation.mockResolvedValue(success())
    resolvePublicRules.mockResolvedValue([])
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    evaluateSimulation.mockReset()
    resolvePublicRules.mockReset()
    await emptyDatabase(prisma)
  })

  it('returns success(false) when no job is pending', async () => {
    const result = await processNextPendingComputation(getEngine)

    expect(result).toEqual(success(false))
    expect(evaluateSimulation).not.toHaveBeenCalled()
  })

  it('evaluates the claimed simulation in its situation, commits its evaluations and marks its job completed', async () => {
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

    const evaluateActionRule = await fakeActionRuleEvaluation()
    let evaluatedKm: unknown
    evaluateSimulation.mockImplementation((evaluatedEngine, ...args) => {
      evaluatedKm = evaluatedEngine.evaluate(
        'transport . voiture . km'
      ).nodeValue
      return evaluateActionRule(evaluatedEngine, ...args)
    })

    const result = await processNextPendingComputation(() => situatedEngine)

    expect(result).toEqual(success(true))
    expect(evaluateSimulation).toHaveBeenCalledExactlyOnceWith(
      situatedEngine,
      simulation.id,
      [],
      { session: expect.anything() }
    )
    expect(evaluatedKm).toBe(12000)

    expect(
      await findPublicRuleEvaluationsBySimulation(simulation.id)
    ).toMatchObject([
      { name: 'actions . transport . voiture . covoiturage', applicable: true },
    ])
    const computation = await findSimulationComputation(simulation.id)
    expect(computation!.status).toBe('completed')
    expect(computation!.completedAt).not.toBeNull()
  })

  // A simulation has both its footprint and its personalized actions, or
  // neither: the action rules are evaluated with the other public rules.
  it('leaves no rule evaluation, action rules included, and marks the job failed when the evaluation throws', async () => {
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withPendingComputation()
      .create()

    evaluateSimulation.mockImplementation(
      await fakeActionRuleEvaluation(() =>
        Promise.reject(new Error('Engine evaluation failed'))
      )
    )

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

    expect(await findPublicRuleEvaluationsBySimulation(simulation.id)).toEqual(
      []
    )
    const computation = await findSimulationComputation(simulation.id)
    expect(computation!.status).toBe('failed')
  })

  // The stored evaluations of a computed simulation are complete for its
  // model: the job fails rather than completing without some of them.
  it('leaves no rule evaluation, marks the job failed and fails with the public rules that cannot be evaluated', async () => {
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withPendingComputation()
      .create()

    const evaluationError = new PublicRulesEvaluationError(1)
    evaluateSimulation.mockImplementation(
      await fakeActionRuleEvaluation(() =>
        Promise.resolve(failure(evaluationError))
      )
    )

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

    expect(await findPublicRuleEvaluationsBySimulation(simulation.id)).toEqual(
      []
    )
    const computation = await findSimulationComputation(simulation.id)
    expect(computation!.status).toBe('failed')
  })

  it('reprocesses a reclaimed stale job without a duplicate-key failure', async () => {
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withStaleProcessingComputation()
      .create()

    evaluateSimulation.mockImplementation(await fakeActionRuleEvaluation())

    const result = await processNextPendingComputation(getEngine)

    expect(result).toEqual(success(true))
    expect(
      await findPublicRuleEvaluationsBySimulation(simulation.id)
    ).toHaveLength(1)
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
})
