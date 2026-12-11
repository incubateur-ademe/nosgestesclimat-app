import { afterEach, describe, expect, it } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { food, housing } from '../../data/themes/index.ts'
import { actionAssessmentFactory } from '../../factories/action-assessment.factory.ts'
import { actionFactory } from '../../factories/action.factory.ts'
import type { Action } from '../../types/action.ts'
import type { ThemeRow } from '../../types/theme.ts'
import { getPersonalizedActionDetails } from '../get-personalized-action-details.service.ts'

/** The factory picks a random theme: pin it to keep the themes apart */
const toActionTheme = ({
  id,
  key,
  slug,
  trackingId,
  title,
  emoji,
}: ThemeRow): Action['theme'] => ({ id, key, slug, trackingId, title, emoji })

describe('getPersonalizedActionDetails', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  describe('action visibility', () => {
    it('returns null when no action matches the slug', async () => {
      const user = await userFactory.create()
      expect(
        await getPersonalizedActionDetails('non-existent', 'fr', user.id)
      ).toBeNull()
    })

    it.each([
      ['draft', () => actionFactory.draft()],
      ['scheduled', () => actionFactory.scheduled()],
      ['deleted', () => actionFactory.published().deleted()],
    ])('returns null when action is %s', async (_, factory) => {
      const user = await userFactory.create()
      const action = await factory().create()
      expect(
        await getPersonalizedActionDetails(action.slug, 'fr', user.id)
      ).toBeNull()
    })
  })

  describe('without assessment', () => {
    it('returns a PersonalizedAction without assessment when userId is undefined', async () => {
      const action = await actionFactory.published().create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        undefined
      )

      expect.assert(result)
      expect(result.action.assessment).toBeNull()
    })

    it('returns a PersonalizedAction without assessment when user has no simulation', async () => {
      const action = await actionFactory.published().create()
      const user = await userFactory.create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect.assert(result)
      expect(result.action.assessment).toBeNull()
    })

    it('returns a PersonalizedAction without assessment when the simulation has no computation (old simulation)', async () => {
      const action = await actionFactory.published().create()
      const user = await userFactory.create()
      await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect.assert(result)
      expect(result.action.assessment).toBeNull()
    })

    it.each(['pending', 'processing', 'failed'] as const)(
      'returns a PersonalizedAction without assessment when the last simulation assessments have not completed (%s)',
      async (status) => {
        const action = await actionFactory.published().create()
        const user = await userFactory.create()

        const olderSimulation = await simulationFactory
          .params({ userId: user.id, createdAt: new Date('2024-01-01') })
          .withStatus('full_result_seen')
          .create()
        await actionAssessmentFactory
          .params({ simulationId: olderSimulation.id, actionId: action.id })
          .applicable({ impact: 500 })
          .create()

        await simulationFactory
          .params({ userId: user.id, createdAt: new Date('2024-06-01') })
          .withStatus('full_result_seen')
          .withComputationStatus(status)
          .create()

        const result = await getPersonalizedActionDetails(
          action.slug,
          'fr',
          user.id
        )

        expect.assert(result)
        expect(result.action.assessment).toBeNull()
      }
    )
  })

  describe('with assessment', () => {
    it('returns a PersonalizedAction with the assessment', async () => {
      const action = await actionFactory.published().create()
      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()

      await actionAssessmentFactory
        .params({ simulationId: simulation.id, actionId: action.id })
        .applicable({ impact: 500 })
        .create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect(result).toEqual({
        action: {
          ...action,
          assessment: { applicable: true, impact: 500 },
          choice: null,
        },
        otherThemeActions: [],
      })
    })

    it('returns the assessment of the latest completed simulation', async () => {
      const action = await actionFactory.published().create()
      const user = await userFactory.create()
      const [older, newer, _justStarted] = await Promise.all([
        simulationFactory
          .withStatus('full_result_seen')
          .params({ userId: user.id, createdAt: new Date('2024-01-01') })
          .create(),
        simulationFactory
          .withStatus('full_result_seen')
          .params({ userId: user.id, createdAt: new Date('2024-06-01') })
          .create(),
        simulationFactory
          .withStatus('answering_major_questions')
          .params({ userId: user.id, createdAt: new Date('2024-12-01') })
          .create(),
      ])

      await Promise.all([
        actionAssessmentFactory
          .params({
            simulationId: older.id,
            actionId: action.id,
            createdAt: new Date('2024-01-02'),
          })
          .applicable({ impact: 800 })
          .create(),
        actionAssessmentFactory
          .params({
            simulationId: newer.id,
            actionId: action.id,
            createdAt: new Date('2024-06-02'),
          })
          .applicable({ impact: 300 })
          .create(),
      ])

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect.assert(result)
      expect(result.action.assessment).toEqual({
        applicable: true,
        impact: 300,
      })
    })

    it('returns a PersonalizedAction when published but pending deletion', async () => {
      const action = await actionFactory.published().pendingDeletion().create()
      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()

      await actionAssessmentFactory
        .params({ simulationId: simulation.id, actionId: action.id })
        .applicable({ impact: 500 })
        .create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect.assert(result)
      expect(result.action.assessment).toEqual({
        applicable: true,
        impact: 500,
      })
    })
  })

  describe('with choice', () => {
    it('returns a PersonalizedAction with the choice', async () => {
      const user = await userFactory.create()
      const action = await actionFactory.published().create()
      await simulationFactory
        .withStatus('full_result_seen')
        .withCompletedComputation()
        .create({
          userId: user.id,
        })

      await actionFactory.chosen({
        actionId: action.id,
        userId: user.id,
      })
      const choice = await prisma.actionChoice.findFirst({
        where: {
          actionId: action.id,
          userId: user.id,
        },
      })

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect(result).toEqual({
        action: {
          ...action,
          assessment: null,
          choice: {
            type: choice?.type,
            chosenAt: choice?.chosenAt,
          },
        },
        otherThemeActions: [],
      })
    })
  })

  describe('when locale is "en"', () => {
    it('returns null when the action has no English translation', async () => {
      const action = await actionFactory.published().create()
      const user = await userFactory.create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'en',
        user.id
      )

      expect(result).toBeNull()
    })

    it('returns the English content resolved from the translation, with assessment', async () => {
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

      const result = await getPersonalizedActionDetails(
        'english-slug',
        'en',
        user.id
      )

      expect(result).toMatchObject({
        action: {
          title: 'English title',
          slug: 'english-slug',
          longDescription: 'English description',
          tips: 'English tips',
          financialIncentives: 'English financial incentives',
          furtherExplore: 'English further explore',
          media,
          metadata,
          language: 'en',
        },
      })
      expect(result?.action.assessment).toEqual({
        applicable: true,
        impact: 500,
      })
    })
  })

  describe('other theme actions', () => {
    it('returns the other visible actions of the same theme', async () => {
      const action = await actionFactory
        .published()
        .params({ theme: toActionTheme(housing) })
        .create()
      const sameTheme = await actionFactory
        .published()
        .params({ theme: action.theme })
        .create()
      await actionFactory
        .published()
        .params({ theme: toActionTheme(food) })
        .create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        undefined
      )

      expect.assert(result)
      expect(result.otherThemeActions.map(({ id }) => id)).toEqual([
        sameTheme.id,
      ])
    })

    it.each([
      ['draft', () => actionFactory.draft()],
      ['scheduled', () => actionFactory.scheduled()],
      ['deleted', () => actionFactory.published().deleted()],
    ])('leaves aside the %s actions of the theme', async (_, factory) => {
      const action = await actionFactory.published().create()
      await factory().params({ theme: action.theme }).create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        undefined
      )

      expect.assert(result)
      expect(result.otherThemeActions).toEqual([])
    })

    it('sorts the assessed actions by descending impact, unassessed ones last', async () => {
      const action = await actionFactory.published().create()
      const [lowImpact, highImpact, unassessed] = await Promise.all([
        actionFactory.published().params({ theme: action.theme }).create(),
        actionFactory.published().params({ theme: action.theme }).create(),
        actionFactory.published().params({ theme: action.theme }).create(),
      ])

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()

      await Promise.all([
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: lowImpact.id })
          .applicable({ impact: 100 })
          .create(),
        actionAssessmentFactory
          .params({ simulationId: simulation.id, actionId: highImpact.id })
          .applicable({ impact: 900 })
          .create(),
      ])

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect.assert(result)
      expect(result.otherThemeActions.map(({ id }) => id)).toEqual([
        highImpact.id,
        lowImpact.id,
        unassessed.id,
      ])
    })

    it('leaves aside the actions the simulation ruled out', async () => {
      const action = await actionFactory.published().create()
      const notApplicable = await actionFactory
        .published()
        .params({ theme: action.theme })
        .create()

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()
      await actionAssessmentFactory
        .params({ simulationId: simulation.id, actionId: notApplicable.id })
        .inapplicable()
        .create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect.assert(result)
      expect(result.otherThemeActions).toEqual([])
    })

    it('keeps the actions without an assessment alongside the ruled out ones', async () => {
      const action = await actionFactory.published().create()
      const [notApplicable, notAssessed] = await Promise.all([
        actionFactory.published().params({ theme: action.theme }).create(),
        actionFactory.published().params({ theme: action.theme }).create(),
      ])

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()
      await actionAssessmentFactory
        .params({ simulationId: simulation.id, actionId: notApplicable.id })
        .inapplicable()
        .create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect.assert(result)
      expect(result.otherThemeActions.map(({ id }) => id)).toEqual([
        notAssessed.id,
      ])
    })

    it('keeps the actions whose applicability could not be determined', async () => {
      const action = await actionFactory.published().create()
      const unknownApplicability = await actionFactory
        .published()
        .params({ theme: action.theme })
        .create()

      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()
      await actionAssessmentFactory
        .params({
          simulationId: simulation.id,
          actionId: unknownApplicability.id,
        })
        .unknownApplicability()
        .create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect.assert(result)
      expect(
        result.otherThemeActions.map(({ id, assessment }) => ({
          id,
          assessment,
        }))
      ).toEqual([
        {
          id: unknownApplicability.id,
          assessment: { applicable: undefined, impact: undefined },
        },
      ])
    })

    it('returns the whole theme when nothing can be personalized', async () => {
      const action = await actionFactory.published().create()
      const sameTheme = await actionFactory
        .published()
        .params({ theme: action.theme })
        .create()
      const user = await userFactory.create()

      const result = await getPersonalizedActionDetails(
        action.slug,
        'fr',
        user.id
      )

      expect.assert(result)
      expect(result.otherThemeActions.map(({ id }) => id)).toEqual([
        sameTheme.id,
      ])
    })
  })
})
