import { faker } from '@faker-js/faker'
import type Engine from 'publicodes'
import type { RawPublicodes } from 'publicodes'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { failure, success } from '../../../../lib/result.ts'
import { transaction } from '../../../../lib/transaction.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import {
  createTestEngine,
  METRIC_RULE,
} from '../../../simulation-computation/factories/engine.factory.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import type { Simulation } from '../../../simulations/types/simulation.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { ActionAssessmentPublicodesError } from '../../errors/action-assessment.error.ts'
import { actionFactory } from '../../factories/action.factory.ts'
import { findActionAssessmentsBySimulation } from '../../repositories/action-assessments.repository.ts'
import { upsertActionChoice } from '../../repositories/action-choice.repository.ts'
import { createAssessActions } from '../assess-actions.service.ts'

const logger = createTestLogger()
const assessActions = createAssessActions({ logger })

const APPLICABLE_RULE_ID = faker.string.uuid()
const NOT_APPLICABLE_RULE_ID = faker.string.uuid()
const TRUE_RULE_ID = faker.string.uuid()
const FALSE_RULE_ID = faker.string.uuid()
const STRING_RULE_ID = faker.string.uuid()
const ZERO_RULE_ID = faker.string.uuid()
const UNANSWERED_RULE_ID = faker.string.uuid()
const NEGATIVE_RULE_ID = faker.string.uuid()
const METRIC_DEPENDENT_RULE_ID = faker.string.uuid()

const testRules: RawPublicodes<string> = {
  ...METRIC_RULE,
  'test . applicable': {
    valeur: 42,
    unité: 'kgCO2e',
    titre: 'Test applicable',
    meta: { id: APPLICABLE_RULE_ID },
  },
  'test . not-applicable': {
    'non applicable si': 'oui',
    valeur: 42,
    unité: 'kgCO2e',
    titre: 'Test not applicable',
    meta: { id: NOT_APPLICABLE_RULE_ID },
  },
  'test . true': {
    valeur: 'oui',
    titre: 'Test true',
    meta: { id: TRUE_RULE_ID },
  },
  'test . false': {
    valeur: 'non',
    titre: 'Test false',
    meta: { id: FALSE_RULE_ID },
  },
  'test . string': {
    valeur: "'texte'",
    titre: 'Test string',
    meta: { id: STRING_RULE_ID },
  },
  'test . zero': {
    valeur: 0,
    unité: 'kgCO2e',
    titre: 'Test zero',
    meta: { id: ZERO_RULE_ID },
  },
  'test . unanswered': {
    question: 'Combien ?',
    unité: 'kgCO2e',
    titre: 'Test unanswered',
    meta: { id: UNANSWERED_RULE_ID },
  },
  'test . negative': {
    valeur: -3.5,
    unité: 'kgCO2e',
    titre: 'Test negative',
    meta: { id: NEGATIVE_RULE_ID },
  },
  'test . metric dependent': {
    valeur: {
      variations: [{ si: "métrique = 'eau'", alors: 5 }, { sinon: 10 }],
    },
    titre: 'Test metric dependent',
    meta: { id: METRIC_DEPENDENT_RULE_ID },
  },
}

describe('assessActions', () => {
  const engine = createTestEngine(testRules)

  let simulation: Simulation

  /**
   * PGlite has a single connection, so a write that bypasses the session
   * would hang the test.
   */
  const assess = (withEngine: Engine = engine) =>
    transaction((session) =>
      assessActions(withEngine, simulation.id, { session })
    )

  const findActionAssessments = () =>
    findActionAssessmentsBySimulation(simulation.id)

  beforeEach(async () => {
    simulation = await simulationFactory.withStatus('full_result_seen').create()
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await emptyDatabase(prisma)
  })

  it('stores applicable and non-applicable action assessments', async () => {
    const [applicableAction, notApplicableAction] = await Promise.all([
      actionFactory.params({ ruleId: APPLICABLE_RULE_ID }).published().create(),
      actionFactory
        .params({ ruleId: NOT_APPLICABLE_RULE_ID })
        .published()
        .create(),
    ])

    expect(await assess()).toEqual(success())

    const assessments = await findActionAssessments()
    expect(assessments).toHaveLength(2)

    const applicableAssessment = assessments.find(
      (a) => a.actionId === applicableAction.id
    )!
    expect(applicableAssessment.applicable).toBe(true)
    expect(applicableAssessment.impact).toBe(42)

    const notApplicableAssessment = assessments.find(
      (a) => a.actionId === notApplicableAction.id
    )!
    expect(notApplicableAssessment.applicable).toBe(false)
    expect(notApplicableAssessment.impact).toBeUndefined()
  })

  it('stores an action valued 0 as applicable without impact', async () => {
    const action = await actionFactory
      .params({ ruleId: ZERO_RULE_ID })
      .published()
      .create()

    await assess()

    expect(await findActionAssessments()).toEqual([
      expect.objectContaining({
        actionId: action.id,
        applicable: true,
        impact: undefined,
      }),
    ])
  })

  it('stores an action with a negative value as applicable with that impact', async () => {
    const action = await actionFactory
      .params({ ruleId: NEGATIVE_RULE_ID })
      .published()
      .create()

    await assess()

    expect(await findActionAssessments()).toEqual([
      expect.objectContaining({
        actionId: action.id,
        applicable: true,
        impact: -3.5,
      }),
    ])
  })

  it('assesses an action with the default metric, carbon', async () => {
    const action = await actionFactory
      .params({ ruleId: METRIC_DEPENDENT_RULE_ID })
      .published()
      .create()

    await assess()

    expect(await findActionAssessments()).toEqual([
      expect.objectContaining({
        actionId: action.id,
        applicable: true,
        impact: 10,
      }),
    ])
  })

  it('stores an action the situation leaves undefined as unassessed', async () => {
    const action = await actionFactory
      .params({ ruleId: UNANSWERED_RULE_ID })
      .published()
      .create()

    await assess()

    expect(await findActionAssessments()).toEqual([
      expect.objectContaining({
        actionId: action.id,
        applicable: undefined,
        impact: undefined,
      }),
    ])
  })

  it('skips actions whose ruleId is not found in the engine', async () => {
    await actionFactory
      .params({ ruleId: faker.string.uuid() })
      .published()
      .create()

    await assess()

    expect(await findActionAssessments()).toHaveLength(0)
  })

  it('skips draft actions', async () => {
    const [publishedAction] = await Promise.all([
      actionFactory.params({ ruleId: APPLICABLE_RULE_ID }).published().create(),
      actionFactory.params({ ruleId: NOT_APPLICABLE_RULE_ID }).draft().create(),
    ])

    await assess()

    expect(await findActionAssessments()).toEqual([
      expect.objectContaining({ actionId: publishedAction.id }),
    ])
  })

  // Assessed once per simulation: a scheduled action skipped now would never
  // show for this simulation once published.
  it('assesses scheduled actions', async () => {
    const action = await actionFactory
      .params({ ruleId: APPLICABLE_RULE_ID })
      .scheduled()
      .create()

    await assess()

    expect(await findActionAssessments()).toEqual([
      expect.objectContaining({ actionId: action.id, applicable: true }),
    ])
  })

  it('skips actions whose rule evaluation throws', async () => {
    await actionFactory
      .params({ ruleId: APPLICABLE_RULE_ID })
      .published()
      .create()

    const thrown = new Error('Engine evaluation failed')
    vi.spyOn(engine, 'evaluate').mockImplementation(() => {
      throw thrown
    })

    await assess()

    expect(await findActionAssessments()).toHaveLength(0)

    // The assessment is dropped, not skipped and forgotten: the failure is
    // reported, whatever the engine threw.
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'rule_evaluation_threw', cause: thrown }),
      {
        actionId: expect.any(String),
        ruleId: APPLICABLE_RULE_ID,
        ruleName: 'test . applicable',
      }
    )
  })

  it.each([
    { value: 'true', type: 'boolean', ruleId: TRUE_RULE_ID },
    { value: 'false', type: 'boolean', ruleId: FALSE_RULE_ID },
    { value: 'a string', type: 'string', ruleId: STRING_RULE_ID },
  ])(
    'skips actions valued $value, assessing the others',
    async ({ type, ruleId }) => {
      const [, applicableAction] = await Promise.all([
        actionFactory.params({ ruleId }).published().create(),
        actionFactory
          .params({ ruleId: APPLICABLE_RULE_ID })
          .published()
          .create(),
      ])

      await assess()

      expect(await findActionAssessments()).toEqual([
        expect.objectContaining({
          actionId: applicableAction.id,
          applicable: true,
          impact: 42,
        }),
      ])
      expect(logger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'unexpected_node_value',
          nodeValue: type,
        }),
        expect.objectContaining({ ruleId })
      )
    }
  )

  it.each([NaN, Infinity, -Infinity])(
    'skips actions whose nodeValue is %s',
    async (nodeValue) => {
      await actionFactory
        .params({ ruleId: APPLICABLE_RULE_ID })
        .published()
        .create()
      // No publicodes formula evaluates to a non-finite number.
      const evaluate = engine.evaluate.bind(engine)
      vi.spyOn(engine, 'evaluate').mockImplementation((expression) => ({
        ...evaluate(expression),
        nodeValue,
      }))

      await assess()

      expect(await findActionAssessments()).toHaveLength(0)

      expect(logger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'unexpected_node_value',
          nodeValue: String(nodeValue),
        }),
        expect.objectContaining({ ruleId: APPLICABLE_RULE_ID })
      )
    }
  )

  describe('of a simulation already assessed', () => {
    it('replaces existing action assessments with fresh evaluations and keeps user action choices untouched', async () => {
      const user = await userFactory.create()
      const ownedSimulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()
      const action = await actionFactory
        .params({ ruleId: APPLICABLE_RULE_ID })
        .published()
        .create()
      await upsertActionChoice({
        userId: user.id,
        actionId: action.id,
        type: 'committed',
      })

      await transaction((session) =>
        assessActions(engine, ownedSimulation.id, { session })
      )
      expect(
        await findActionAssessmentsBySimulation(ownedSimulation.id)
      ).toEqual([
        expect.objectContaining({
          actionId: action.id,
          applicable: true,
          impact: 42,
        }),
      ])

      const updatedEngine = createTestEngine({
        ...METRIC_RULE,
        'test . applicable': {
          valeur: 120,
          unité: 'kgCO2e',
          titre: 'Test applicable',
          meta: { id: APPLICABLE_RULE_ID },
        },
      })
      await transaction((session) =>
        assessActions(updatedEngine, ownedSimulation.id, { session })
      )

      expect(
        await findActionAssessmentsBySimulation(ownedSimulation.id)
      ).toEqual([
        expect.objectContaining({
          actionId: action.id,
          applicable: true,
          impact: 120,
        }),
      ])
      expect(
        await prisma.actionChoice.findUnique({
          where: { userId_actionId: { userId: user.id, actionId: action.id } },
        })
      ).toMatchObject({ type: 'committed' })
    })

    it('includes an action published since the previous assessment', async () => {
      await actionFactory
        .params({ ruleId: APPLICABLE_RULE_ID })
        .published()
        .create()
      await assess()
      await actionFactory
        .params({ ruleId: NOT_APPLICABLE_RULE_ID })
        .published()
        .create()

      await assess()

      expect(await findActionAssessments()).toHaveLength(2)
    })

    it('keeps existing assessments when the re-assessment fails before writing', async () => {
      const action = await actionFactory
        .params({ ruleId: APPLICABLE_RULE_ID })
        .published()
        .create()
      await assess()

      const result = await assess(
        createTestEngine({ ...METRIC_RULE, 'test . no-meta': { valeur: 42 } })
      )

      expect(result).toEqual(
        failure(expect.any(ActionAssessmentPublicodesError))
      )
      expect(await findActionAssessments()).toEqual([
        expect.objectContaining({ actionId: action.id, impact: 42 }),
      ])
    })
  })

  describe('fails with ActionAssessmentPublicodesError', () => {
    it('when there are no actions in database', async () => {
      expect(await assess()).toEqual(
        failure(expect.any(ActionAssessmentPublicodesError))
      )
    })

    it('when no publicodes rules have meta.id', async () => {
      await actionFactory
        .params({ ruleId: APPLICABLE_RULE_ID })
        .published()
        .create()

      expect(
        await assess(
          createTestEngine({ ...METRIC_RULE, 'test . no-meta': { valeur: 42 } })
        )
      ).toEqual(failure(expect.any(ActionAssessmentPublicodesError)))
      expect(await findActionAssessments()).toHaveLength(0)
    })
  })
})
