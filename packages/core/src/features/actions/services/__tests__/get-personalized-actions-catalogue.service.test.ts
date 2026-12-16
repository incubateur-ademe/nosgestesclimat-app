import { afterEach, describe, expect, it } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { ruleFactory } from '../../../models/factories/rule.factory.ts'
import type { Rule } from '../../../models/types/rule.ts'
import { ruleEvaluationFactory } from '../../../simulations/factories/rule-evaluation.factory.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { actionFactory } from '../../factories/action.factory.ts'
import { getPersonalizedActionDetails } from '../get-personalized-action-details.service.ts'
import { getPersonalizedActionsCatalogue } from '../get-personalized-actions-catalogue.service.ts'

/** An action linked to a rule of its own, published unless told otherwise. */
const createActionWithRule = async (factory = actionFactory.published()) => {
  const rule = await ruleFactory.create()
  const action = await factory.create({ ruleId: rule.id })
  return { action, rule }
}

/** The evaluation of `rule` for `simulation`, to be given its applicability. */
const evaluationOf = (rule: Rule, simulation: { id: string }) =>
  ruleEvaluationFactory.rule(rule).params({ simulationId: simulation.id })

describe('getPersonalizedActionsCatalogue', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns null status, no actions and no top actions when there are no actions', async () => {
    const user = await userFactory.create()
    const result = await getPersonalizedActionsCatalogue(user.id, 'fr')
    expect(result.assessmentStatus).toBeNull()
    expect(result.actions).toEqual([])
    expect(result.topActions).toEqual([])
  })

  describe('when the user has no simulation', () => {
    it('returns null status, all visible actions without assessments, and no top actions', async () => {
      const action = await actionFactory.published().create()
      const user = await userFactory.create()

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')
      expect(result).toEqual({
        assessmentStatus: null,
        actions: [expect.objectContaining({ id: action.id, assessment: null })],
        topActions: [],
        plan: null,
      })
    })
  })

  describe('when the latest finished simulation has no computation', () => {
    it('returns "not-programmed" status, all visible actions without assessments, and no top actions', async () => {
      const action = await actionFactory.published().create()
      const user = await userFactory.create()
      await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')
      expect(result).toEqual({
        assessmentStatus: 'never-assessed',
        actions: [expect.objectContaining({ id: action.id, assessment: null })],
        topActions: [],
        plan: null,
      })
    })

    it('does not fall back to the assessments of an older computed simulation', async () => {
      // Regression: a completed computation from an older simulation used to
      // filter actions assessed for the latest one, emptying the catalogue.
      const { action, rule } = await createActionWithRule()
      const user = await userFactory.create()
      const older = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id, createdAt: new Date('2024-01-01') })
        .withCompletedComputation()
        .create()
      // Model unsupported at completion: finished but never computed.
      await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id, createdAt: new Date('2024-06-01') })
        .withModelVersion({ publishedTag: '1.0.0' })
        .create()
      await evaluationOf(rule, older).applicable(1000).create()

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      expect(result).toEqual({
        assessmentStatus: 'never-assessed',
        actions: [expect.objectContaining({ id: action.id, assessment: null })],
        topActions: [],
        plan: null,
      })
    })
  })

  describe('when the latest simulation computation is not yet completed', () => {
    it.each(['pending', 'processing', 'failed'] as const)(
      'returns "%s" status and all visible actions without assessments',
      async (status) => {
        const action = await actionFactory.published().create()
        const user = await userFactory.create()
        await simulationFactory
          .withStatus('full_result_seen')
          .params({ userId: user.id })
          .withComputationStatus(status)
          .create()

        const result = await getPersonalizedActionsCatalogue(user.id, 'fr')
        expect(result).toEqual({
          assessmentStatus: status,
          actions: [
            expect.objectContaining({ id: action.id, assessment: null }),
          ],
          topActions: [],
          plan: null,
        })
      }
    )

    it('returns no assessments and the in-progress computation status of the latest completed simulation, ignoring an unfinished one', async () => {
      const [applicable, inapplicable] = await Promise.all([
        createActionWithRule(),
        createActionWithRule(),
      ])

      const user = await userFactory.create()
      const [older] = await Promise.all([
        simulationFactory
          .withStatus('full_result_seen')
          .params({ userId: user.id, createdAt: new Date('2024-01-01') })
          .withCompletedComputation()
          .create(),
        simulationFactory
          .withStatus('full_result_seen')
          .params({ userId: user.id, createdAt: new Date('2024-06-01') })
          .withPendingComputation()
          .create(),
        simulationFactory
          .withStatus('answering_major_questions')
          .params({ userId: user.id, createdAt: new Date('2024-12-01') })
          .create(),
      ])

      await Promise.all([
        evaluationOf(applicable.rule, older).applicable(1000).create(),
        evaluationOf(inapplicable.rule, older).notApplicable().create(),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')
      expect(result).toEqual({
        assessmentStatus: 'pending',
        actions: expect.arrayContaining([
          expect.objectContaining({
            id: applicable.action.id,
            assessment: null,
          }),
          expect.objectContaining({
            id: inapplicable.action.id,
            assessment: null,
          }),
        ]),
        topActions: [],
        plan: null,
      })
    })
  })

  describe('when the latest simulation computation is completed', () => {
    it('returns the completed assessments even when a newer simulation is unfinished', async () => {
      const user = await userFactory.create()
      const completed = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id, createdAt: new Date('2024-01-01') })
        .withCompletedComputation()
        .create()
      // A more recent simulation the user started but never finished: it has
      // no computation and must not shadow the previous completed one.
      await simulationFactory
        .withStatus('answering_major_questions')
        .params({ userId: user.id, createdAt: new Date('2024-12-01') })
        .create()

      const [applicable, inapplicable] = await Promise.all([
        createActionWithRule(),
        createActionWithRule(),
      ])
      await Promise.all([
        evaluationOf(applicable.rule, completed).applicable(1000).create(),
        evaluationOf(inapplicable.rule, completed).notApplicable().create(),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      expect(result).toEqual({
        assessmentStatus: 'completed',
        actions: [
          {
            ...applicable.action,
            assessment: { applicable: true, impact: 1000 },
            choice: null,
          },
        ],
        topActions: [
          {
            ...applicable.action,
            assessment: { applicable: true, impact: 1000 },
            choice: null,
          },
        ],
        plan: null,
      })
    })

    it('returns only applicable actions sorted by impact desc, unknown impact last', async () => {
      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .withCompletedComputation()
        .create()

      const [high, low, zeroImpact, inapplicable, notDefined, notANumber] =
        await Promise.all([
          createActionWithRule(),
          createActionWithRule(),
          createActionWithRule(),
          createActionWithRule(),
          createActionWithRule(),
          createActionWithRule(),
          // An action whose rule has no evaluation for the simulation
          createActionWithRule(),
        ])

      await Promise.all([
        evaluationOf(high.rule, simulation).applicable(1000).create(),
        evaluationOf(low.rule, simulation).applicable(200).create(),
        evaluationOf(zeroImpact.rule, simulation).applicable(0).create(),
        evaluationOf(inapplicable.rule, simulation).notApplicable().create(),
        evaluationOf(notDefined.rule, simulation).notDefined().create(),
        evaluationOf(notANumber.rule, simulation).applicable('oui').create(),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      expect(result).toEqual({
        assessmentStatus: 'completed',
        actions: [
          {
            ...high.action,
            assessment: { applicable: true, impact: 1000 },
            choice: null,
          },
          {
            ...low.action,
            assessment: { applicable: true, impact: 200 },
            choice: null,
          },
          {
            ...zeroImpact.action,
            assessment: { applicable: true, impact: undefined },
            choice: null,
          },
          {
            ...notANumber.action,
            assessment: { applicable: true, impact: undefined },
            choice: null,
          },
        ],
        topActions: [
          {
            ...high.action,
            assessment: { applicable: true, impact: 1000 },
            choice: null,
          },
          {
            ...low.action,
            assessment: { applicable: true, impact: 200 },
            choice: null,
          },
        ],
        plan: null,
      })
    })

    it('returns at most 3 top actions when more than 3 actions have impact', async () => {
      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .withCompletedComputation()
        .create()

      const [first, second, third, fourth] = await Promise.all([
        createActionWithRule(),
        createActionWithRule(),
        createActionWithRule(),
        createActionWithRule(),
      ])

      await Promise.all([
        evaluationOf(first.rule, simulation).applicable(1000).create(),
        evaluationOf(second.rule, simulation).applicable(800).create(),
        evaluationOf(third.rule, simulation).applicable(600).create(),
        evaluationOf(fourth.rule, simulation).applicable(400).create(),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      expect(result.topActions).toEqual([
        {
          ...first.action,
          assessment: { applicable: true, impact: 1000 },
          choice: null,
        },
        {
          ...second.action,
          assessment: { applicable: true, impact: 800 },
          choice: null,
        },
        {
          ...third.action,
          assessment: { applicable: true, impact: 600 },
          choice: null,
        },
      ])
    })

    it('excludes deleted and unpublished actions', async () => {
      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .withCompletedComputation()
        .create()

      const [draft, scheduled, deleted] = await Promise.all([
        createActionWithRule(actionFactory.draft()),
        createActionWithRule(actionFactory.published().scheduled()),
        createActionWithRule(actionFactory.published().deleted()),
      ])

      await Promise.all([
        evaluationOf(draft.rule, simulation).applicable(300).create(),
        evaluationOf(scheduled.rule, simulation).applicable(400).create(),
        evaluationOf(deleted.rule, simulation).applicable(500).create(),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')
      expect(result).toEqual({
        assessmentStatus: 'completed',
        actions: [],
        topActions: [],
        plan: null,
      })
    })

    it('returns a plan when a user has committed an action', async () => {
      const { action, rule } = await createActionWithRule()

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .withCompletedComputation()
        .create()
      await evaluationOf(rule, simulation).applicable(1000).create()
      await actionFactory.chosen({
        actionId: action.id,
        userId: user.id,
      })

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      const personalizedAction = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect(result.plan).toEqual({
        numberOfCommittedActions: 1,
        totalImpact: personalizedAction?.action?.assessment?.impact ?? 0,
      })
    })

    it('returns a plan with the summed impact of the chosen actions', async () => {
      const [first, second] = await Promise.all([
        createActionWithRule(),
        createActionWithRule(),
      ])

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .withCompletedComputation()
        .create()
      await Promise.all([
        evaluationOf(first.rule, simulation).applicable(1000).create(),
        evaluationOf(second.rule, simulation).applicable(1000).create(),
      ])
      await Promise.all([
        actionFactory.chosen({
          actionId: first.action.id,
          userId: user.id,
        }),
        actionFactory.chosen({
          actionId: second.action.id,
          userId: user.id,
        }),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      const [personalizedAction1, personalizedAction2] = await Promise.all([
        getPersonalizedActionDetails(first.action.slug, 'fr', user.id),
        getPersonalizedActionDetails(second.action.slug, 'fr', user.id),
      ])

      expect(result.plan).toEqual({
        numberOfCommittedActions: 2,
        totalImpact:
          (personalizedAction1?.action?.assessment?.impact ?? 0) +
          (personalizedAction2?.action?.assessment?.impact ?? 0),
      })
    })
  })

  describe('when locale is "en"', () => {
    it('falls back to French content for actions with no English translation', async () => {
      const action = await actionFactory.published().create()
      const user = await userFactory.create()

      const result = await getPersonalizedActionsCatalogue(user.id, 'en')

      expect(result.actions).toEqual([
        expect.objectContaining({
          id: action.id,
          title: action.title,
          slug: action.slug,
          language: 'fr',
        }),
      ])
    })

    it('includes actions with an English translation, using its content', async () => {
      const media = {
        type: 'image',
        title: 'English media title',
        src: 'https://example.com/image.jpg',
        alt: 'alt text',
      } as const
      const metadata = {
        title: 'English SEO title',
        description: 'English SEO description',
        jsonLd: { '@context': 'https://schema.org', '@graph': [] },
      } as const
      const { action, rule } = await createActionWithRule(
        actionFactory.published().withTranslations({
          en: {
            title: 'English title',
            slug: 'english-slug',
            longDescription: 'English description',
            tips: 'English tips',
            financialIncentives: 'English financial incentives',
            furtherExplore: 'English further explore',
            media,
            metadata,
          },
        })
      )

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()
      await evaluationOf(rule, simulation).applicable(500).create()

      const result = await getPersonalizedActionsCatalogue(user.id, 'en')

      expect(result.actions).toEqual([
        expect.objectContaining({
          id: action.id,
          title: 'English title',
          longDescription: 'English description',
          tips: 'English tips',
          financialIncentives: 'English financial incentives',
          furtherExplore: 'English further explore',
          media,
          metadata,
          assessment: { applicable: true, impact: 500 },
        }),
      ])
    })
  })
})
