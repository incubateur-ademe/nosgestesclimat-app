import { afterEach, describe, expect, it } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { actionAssessmentFactory } from '../../factories/action-assessment.factory.ts'
import { actionFactory } from '../../factories/action.factory.ts'
import { getPersonalizedActionDetails } from '../get-personalized-action-details.service.ts'
import { getPersonalizedActionsCatalogue } from '../get-personalized-actions-catalogue.service.ts'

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
      const action = await actionFactory.published().create()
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
      await actionAssessmentFactory
        .params({ simulationId: older.id, actionId: action.id })
        .applicable({ impact: 1000 })
        .create()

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
        actionFactory.published().create(),
        actionFactory.published().create(),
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
        actionAssessmentFactory
          .params({ simulationId: older.id, actionId: applicable.id })
          .applicable({ impact: 1000 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: older.id, actionId: inapplicable.id })
          .inapplicable()
          .create(),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')
      expect(result).toEqual({
        assessmentStatus: 'pending',
        actions: expect.arrayContaining([
          expect.objectContaining({ id: applicable.id, assessment: null }),
          expect.objectContaining({ id: inapplicable.id, assessment: null }),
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
        actionFactory.published().create(),
        actionFactory.published().create(),
      ])
      await Promise.all([
        actionAssessmentFactory
          .params({ simulationId: completed.id, actionId: applicable.id })
          .applicable({ impact: 1000 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: completed.id, actionId: inapplicable.id })
          .inapplicable()
          .create(),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      expect(result).toEqual({
        assessmentStatus: 'completed',
        actions: [
          {
            ...applicable,
            assessment: { applicable: true, impact: 1000 },
            choice: null,
          },
        ],
        topActions: [
          {
            ...applicable,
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

      const [high, low, noImpact, inapplicable, unknownApplicability] =
        await Promise.all([
          actionFactory.published().create(),
          actionFactory.published().create(),
          actionFactory.published().create(),
          actionFactory.published().create(),
          actionFactory.published().create(),
        ])

      await Promise.all([
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: high.id })
          .applicable({ impact: 1000 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: low.id })
          .applicable({ impact: 200 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: noImpact.id })
          .applicable({ impact: undefined })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: inapplicable.id })
          .inapplicable()
          .create(),
        actionAssessmentFactory
          .params({
            simulationId: simulation.id,
            actionId: unknownApplicability.id,
          })
          .unknownApplicability()
          .create(),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      expect(result).toEqual({
        assessmentStatus: 'completed',
        actions: [
          {
            ...high,
            assessment: { applicable: true, impact: 1000 },
            choice: null,
          },
          {
            ...low,
            assessment: { applicable: true, impact: 200 },
            choice: null,
          },
          {
            ...noImpact,
            assessment: { applicable: true, impact: undefined },
            choice: null,
          },
        ],
        topActions: [
          {
            ...high,
            assessment: { applicable: true, impact: 1000 },
            choice: null,
          },
          {
            ...low,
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
        actionFactory.published().create(),
        actionFactory.published().create(),
        actionFactory.published().create(),
        actionFactory.published().create(),
      ])

      await Promise.all([
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: first.id })
          .applicable({ impact: 1000 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: second.id })
          .applicable({ impact: 800 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: third.id })
          .applicable({ impact: 600 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: fourth.id })
          .applicable({ impact: 400 })
          .create(),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      expect(result.topActions).toEqual([
        {
          ...first,
          assessment: { applicable: true, impact: 1000 },
          choice: null,
        },
        {
          ...second,
          assessment: { applicable: true, impact: 800 },
          choice: null,
        },
        {
          ...third,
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
        actionFactory.draft().create(),
        actionFactory.published().scheduled().create(),
        actionFactory.published().deleted().create(),
      ])

      await Promise.all([
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: draft.id })
          .applicable({ impact: 300 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: scheduled.id })
          .applicable({ impact: 400 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: deleted.id })
          .applicable({ impact: 500 })
          .create(),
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
      const action = await actionFactory.published().create()

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .withCompletedComputation()
        .create()
      await actionAssessmentFactory
        .params({ simulationId: simulation.id, actionId: action.id })
        .applicable({ impact: 1000 })
        .create()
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
      const [action1, action2] = await Promise.all([
        actionFactory.published().create(),
        actionFactory.published().create(),
      ])

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .withCompletedComputation()
        .create()
      await Promise.all([
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: action1.id })
          .applicable({ impact: 1000 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: action2.id })
          .applicable({ impact: 1000 })
          .create(),
      ])
      await Promise.all([
        actionFactory.chosen({
          actionId: action1.id,
          userId: user.id,
        }),
        actionFactory.chosen({
          actionId: action2.id,
          userId: user.id,
        }),
      ])

      const result = await getPersonalizedActionsCatalogue(user.id, 'fr')

      const [personalizedAction1, personalizedAction2] = await Promise.all([
        getPersonalizedActionDetails(action1.slug, 'fr', user.id),
        getPersonalizedActionDetails(action2.slug, 'fr', user.id),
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
      const action = await actionFactory
        .published()
        .withTranslations({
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
        .create()

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()
      await actionAssessmentFactory
        .params({ simulationId: simulation.id, actionId: action.id })
        .applicable({ impact: 500 })
        .create()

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
