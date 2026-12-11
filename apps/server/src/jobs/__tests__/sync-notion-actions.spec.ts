import { faker } from '@faker-js/faker'
import { actionFactory } from '@nosgestesclimat/core/features/actions/factories/action.factory'
import { findAllActions } from '@nosgestesclimat/core/features/actions/repositories/actions.repository'
import { findThemes } from '@nosgestesclimat/core/features/actions/repositories/themes.repository'
import type { Action } from '@nosgestesclimat/core/features/actions/types/action'
import { ruleFactory } from '@nosgestesclimat/core/features/models/factories/rule.factory'
import { findRule } from '@nosgestesclimat/core/features/models/repositories/rules.repository'
import {
  createTestEngine,
  METRIC_RULE,
} from '@nosgestesclimat/core/features/simulation-computation/factories/engine.factory'
import { prisma } from '@nosgestesclimat/core/prisma/client'
import { emptyDatabase } from '@nosgestesclimat/core/test-utils/empty-database'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import logger from '../../logger.ts'
import {
  getPropertyValue,
  syncNotionActions,
  type NotionRawRow,
} from '../sync-notion-actions.ts'

let validTheme: Action['theme']

const actionDatabaseId = faker.string.uuid()

beforeAll(async () => {
  const themes = await findThemes()
  const theme = themes.find((t) => t.key === 'food')!
  const { id, key, slug, trackingId, title, emoji } = theme
  validTheme = { id, key, slug, trackingId, title, emoji }
})

describe('syncNotionActions', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('creates new actions from valid Notion rows', async () => {
    const row1 = buildNotionRow()
    const row2 = buildNotionRow()
    const fetchAllPages = vi.fn().mockResolvedValue([row1, row2])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    const actions = await findAllActions('fr')
    expect(sorted(actions)).toEqual(
      sorted([row1, row2]).map((row) => {
        return {
          id: expect.any(String),
          title: row.front_title_fr,
          slug: row.slug,
          trackingId: row.tracking_id,
          language: 'fr',
          longDescription: row.long_description_fr,
          theme: validTheme,
          ruleId: row.rule_id,
          ruleIdV2: null,
          targeted: row.targeted,
          metadata: {},
          publishedAt: null,
          deletedAt: null,
        } satisfies Action
      })
    )
  })

  it('syncs the optional short description', async () => {
    const withShortDescription = buildNotionRow({
      short_description_fr: 'A short teaser',
    })
    const withoutShortDescription = buildNotionRow()
    const fetchAllPages = vi
      .fn()
      .mockResolvedValue([withShortDescription, withoutShortDescription])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    const actions = await findAllActions('fr')
    expect(
      actions.find((a) => a.slug === withShortDescription.slug)?.description
    ).toBe('A short teaser')
    expect(
      actions.find((a) => a.slug === withoutShortDescription.slug)?.description
    ).toBeUndefined()
  })

  it('syncs whether the action is targeted', async () => {
    const targeted = buildNotionRow({ targeted: true })
    const forEveryone = buildNotionRow({ targeted: false })
    const fetchAllPages = vi.fn().mockResolvedValue([targeted, forEveryone])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    const actions = await findAllActions('fr')
    expect(actions.find((a) => a.slug === targeted.slug)?.targeted).toBe(true)
    expect(actions.find((a) => a.slug === forEveryone.slug)?.targeted).toBe(
      false
    )
  })

  it('leaves the action untargeted when Notion has no targeted column', async () => {
    const existing = await actionFactory.create({
      slug: 'my-slug',
      targeted: true,
    })
    const { targeted: _, ...row } = buildNotionRow({ slug: existing.slug })
    const fetchAllPages = vi.fn().mockResolvedValue([row])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    const [action] = await findAllActions('fr')
    expect(action.targeted).toBeUndefined()
  })

  it('updates existing actions matched by slug', async () => {
    const existing = await actionFactory.create({
      slug: 'my-slug',
    })
    const row = buildNotionRow({
      slug: 'my-slug',
      tracking_id: 'updated_tracking_id',
      rule_id: faker.string.uuid(),
      front_title_fr: 'Updated Title',
      short_description_fr: 'Updated short description',
      long_description_fr: 'Updated long description',
      media_fr:
        '<script data-name="impact-co2" src="https://impactco2.fr/iframe.js" data-type="transport" data-search="?theme=default&language=fr&km=10"></script>',
      media_title_fr: 'updated media_title_fr',
      tips_fr: 'updated tips_fr',
      financial_incentives_fr: 'updated financial_incentives_fr',
      further_explore_fr: 'updated further_explore_fr',
      seo_title_fr: 'updated seo_title_fr',
      seo_description_fr: 'updated seo_description_fr',
      seo_json_ld: '{"@context": "https://schema.org","@graph": []}',
      published_at: new Date('2025-01-15').toISOString(),
    })
    const fetchAllPages = vi.fn().mockResolvedValue([row])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    const actions = await findAllActions('fr')
    expect(actions).toEqual([
      {
        ...existing,
        slug: 'my-slug',
        trackingId: row.tracking_id,
        theme: validTheme,
        ruleId: row.rule_id,
        targeted: row.targeted,
        title: row.front_title_fr,
        description: row.short_description_fr,
        longDescription: row.long_description_fr,
        media: {
          type: 'impact_co2',
          title: row.media_title_fr,
          data: {
            type: 'transport',
            options: { km: '10' },
          },
        },
        tips: row.tips_fr,
        financialIncentives: row.financial_incentives_fr,
        furtherExplore: row.further_explore_fr,
        metadata: {
          title: row.seo_title_fr,
          description: row.seo_description_fr,
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [],
          },
        },
        publishedAt: new Date(row.published_at),
      } satisfies Action,
    ])
  })

  it('supports removing previously set optional fields', async () => {
    const existing = await actionFactory.create({
      slug: 'my-slug',
      description: 'existing short description',
      tips: 'existing tips',
      financialIncentives: 'existing incentives',
      furtherExplore: 'existing further explore',
      media: {
        type: 'impact_co2',
        title: 'existing media title',
        data: {
          type: 'transport',
          options: { km: '5' },
        },
      },
      metadata: {
        title: 'existing seo title',
        description: 'existing seo description',
        jsonLd: { '@context': 'https://schema.org', '@graph': [] },
      },
      publishedAt: new Date('2025-01-01'),
    })
    const row = buildNotionRow({
      slug: 'my-slug',
      short_description_fr: '',
      tips_fr: '',
      financial_incentives_fr: '',
      further_explore_fr: '',
      seo_title_fr: '',
      seo_description_fr: '',
      seo_json_ld: '',
      published_at: '',
      media_fr: '',
      media_title_fr: '',
    })
    const fetchAllPages = vi.fn().mockResolvedValue([row])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    const actions = await findAllActions('fr')
    expect(actions).toEqual([
      {
        ...existing,
        slug: 'my-slug',
        trackingId: row.tracking_id,
        theme: validTheme,
        ruleId: row.rule_id,
        targeted: row.targeted,
        title: row.front_title_fr,
        description: undefined,
        longDescription: row.long_description_fr,
        media: undefined,
        tips: undefined,
        financialIncentives: undefined,
        furtherExplore: undefined,
        metadata: {
          title: undefined,
          description: undefined,
          jsonLd: undefined,
        },
        publishedAt: null,
      } satisfies Action,
    ])
  })

  it('soft-deletes actions absent from Notion', async () => {
    const toBeDeleted = await actionFactory.create()
    const controlRow = buildNotionRow() // different slug
    const fetchAllPages = vi.fn().mockResolvedValue([controlRow])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    const { active, deleted } = await findAllActionsGroupedByStatus()
    expect(active).toEqual([expect.objectContaining({ slug: controlRow.slug })])
    expect(deleted).toEqual([{ ...toBeDeleted, deletedAt: expect.any(Date) }])
  })

  it('skips rows that fail schema validation', async () => {
    const row1 = buildNotionRow({ slug: 'INVALID SLUG!' })
    const row2 = buildNotionRow({ tracking_id: 'invalid tracking id!' })
    const fetchAllPages = vi.fn().mockResolvedValue([row1, row2])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    expect(await findAllActions('fr')).toEqual([])
  })

  it('skips rows with unknown theme', async () => {
    const row = buildNotionRow({ theme: 'Invalid Theme' })
    const fetchAllPages = vi.fn().mockResolvedValue([row])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    expect(await findAllActions('fr')).toEqual([])
  })

  it('does not soft-delete an existing action when an invalid row shares its slug', async () => {
    const existing = await actionFactory.create({ slug: 'my-slug' })
    // Row has correct slug but unknown theme thus fails theme validation
    // but slug is still in allNotionActionSlugs, so the DB action is protected
    const row = buildNotionRow({
      slug: 'my-slug',
      theme: 'Invalid Theme',
    })
    const fetchAllPages = vi.fn().mockResolvedValue([row])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    expect(await findAllActions('fr')).toEqual([existing])
  })

  it('handles mixed create, update and soft-delete in one sync', async () => {
    const [toUpdate, toDelete] = await Promise.all([
      actionFactory.create({ slug: 'action-a' }),
      actionFactory.create({ slug: 'action-b' }),
    ])
    const updatedRow = buildNotionRow({
      slug: 'action-a',
      front_title_fr: 'Updated title',
    })
    const createdRow = buildNotionRow()
    const fetchAllPages = vi.fn().mockResolvedValue([updatedRow, createdRow])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    const { active, deleted } = await findAllActionsGroupedByStatus()
    expect(sorted(active)).toEqual(
      sorted([
        {
          ...toUpdate,
          title: 'Updated title',
          trackingId: updatedRow.tracking_id,
          // the row has no short description column at all, so the existing
          // one is left untouched
          longDescription: updatedRow.long_description_fr,
          ruleId: updatedRow.rule_id,
          targeted: updatedRow.targeted,
          theme: validTheme,
          publishedAt: null,
        },
        {
          id: expect.any(String),
          title: createdRow.front_title_fr,
          slug: createdRow.slug,
          trackingId: createdRow.tracking_id,
          language: 'fr',
          description: undefined,
          longDescription: createdRow.long_description_fr,
          theme: validTheme,
          ruleId: createdRow.rule_id,
          ruleIdV2: null,
          targeted: createdRow.targeted,
          media: undefined,
          tips: undefined,
          financialIncentives: undefined,
          furtherExplore: undefined,
          metadata: {
            title: undefined,
            description: undefined,
            jsonLd: undefined,
          },
          publishedAt: null,
          deletedAt: null,
        },
      ])
    )
    expect(deleted).toEqual([{ ...toDelete, deletedAt: expect.any(Date) }])
  })

  describe('Rule link', () => {
    it('links the action to its public rule, creating the Rule row', async () => {
      const row = buildNotionRow({
        rule_name: 'transport . voiture . voyageurs',
      })
      const fetchAllPages = vi.fn().mockResolvedValue([row])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const rule = await findRule({ name: 'transport . voiture . voyageurs' })
      expect(rule).toEqual({
        id: expect.any(Number),
        name: 'transport . voiture . voyageurs',
        public: true,
        appliesToWaterMetric: false,
      })
      const actions = await findAllActions('fr')
      expect(actions).toEqual([
        expect.objectContaining({ slug: row.slug, ruleIdV2: rule!.id }),
      ])
    })

    it('links an existing action to the Rule row already stored for its rule', async () => {
      // Stored as a missing variable before the model made it public
      const stored = await ruleFactory.create({
        name: 'transport . voiture . voyageurs',
        public: false,
      })
      await actionFactory.create({ slug: 'my-slug' })
      const row = buildNotionRow({
        slug: 'my-slug',
        rule_name: 'transport . voiture . voyageurs',
      })
      const fetchAllPages = vi.fn().mockResolvedValue([row])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      expect(
        await findRule({ name: 'transport . voiture . voyageurs' })
      ).toEqual({ ...stored, public: true })
      expect(await findAllActions('fr')).toEqual([
        expect.objectContaining({ slug: 'my-slug', ruleIdV2: stored.id }),
      ])
    })

    it('links the action to the default-metric row of a rule with a water version', async () => {
      const engine = createTestEngine({
        ...METRIC_RULE,
        'logement . chauffage': {
          public: 'oui',
          'empreinte eau': 'oui',
          valeur: 1,
        },
      })
      const waterRow = await ruleFactory.create({
        name: 'logement . chauffage',
        appliesToWaterMetric: true,
      })
      const row = buildNotionRow({ rule_name: 'logement . chauffage' })
      const fetchAllPages = vi.fn().mockResolvedValue([row])

      await syncNotionActions({
        fetchAllPages,
        actionDatabaseId,
        getEngine: () => Promise.resolve(engine),
      })

      const defaultRow = await findRule({ name: 'logement . chauffage' })
      expect(defaultRow).toEqual({
        id: expect.any(Number),
        name: 'logement . chauffage',
        public: true,
        appliesToWaterMetric: false,
      })
      expect(defaultRow!.id).not.toBe(waterRow.id)
      expect(await findAllActions('fr')).toEqual([
        expect.objectContaining({ slug: row.slug, ruleIdV2: defaultRow!.id }),
      ])
    })

    it.each([
      {
        reason: 'unknown_rule',
        description: 'a rule name unknown to the model',
        ruleName: 'transport . voiture . inconnue',
      },
      {
        reason: 'non_public_rule',
        description: 'a rule that is not public',
        ruleName: 'transport . voiture . empreinte',
      },
    ])(
      'skips a row naming $description, and writes no Rule row',
      async ({ reason, ruleName }) => {
        const warnSpy = vi.spyOn(logger, 'warn')
        const row = buildNotionRow({ rule_name: ruleName })
        const fetchAllPages = vi.fn().mockResolvedValue([row])

        await syncNotionActions({ fetchAllPages, actionDatabaseId })

        expect(await findAllActions('fr')).toEqual([])
        expect(await findRule({ name: ruleName })).toBeNull()
        expect(warnSpy).toHaveBeenCalledWith(
          `Row "${row.slug}" failed validation and was ignored`,
          expect.objectContaining({ reason })
        )
      }
    )

    it('leaves the action unlinked when the row names no rule', async () => {
      const linked = await ruleFactory.create()
      await actionFactory.create({ slug: 'my-slug', ruleIdV2: linked.id })
      const updatedRow = buildNotionRow({ slug: 'my-slug', rule_name: '' })
      const createdRow = buildNotionRow()
      const fetchAllPages = vi.fn().mockResolvedValue([updatedRow, createdRow])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const actions = await findAllActions('fr')
      expect(actions).toHaveLength(2)
      expect(actions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ slug: 'my-slug', ruleIdV2: null }),
          expect.objectContaining({ slug: createdRow.slug, ruleIdV2: null }),
        ])
      )
    })
  })

  it('skips sync when Notion returns 0 rows to protect production data', async () => {
    const existing = await actionFactory.create()
    const fetchAllPages = vi.fn().mockResolvedValue([])

    await syncNotionActions({ fetchAllPages, actionDatabaseId })

    expect(await findAllActions('fr')).toEqual([existing])
  })

  describe('English translations', () => {
    it('always creates a French translation row alongside the legacy columns', async () => {
      const row = buildNotionRow({
        front_title_en: 'English title',
        slug_en: 'english-slug',
        long_description_en: 'English description',
      })
      const fetchAllPages = vi.fn().mockResolvedValue([row])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const [action] = await findAllActions('fr')
      const translation = await findActionTranslation(action.id, 'fr')
      expect(translation).toMatchObject({
        title: row.front_title_fr,
        longDescription: row.long_description_fr,
      })
    })

    it('creates an English translation when all required fields are present', async () => {
      const row = buildNotionRow({
        front_title_en: 'English title',
        slug_en: 'english-slug',
        long_description_en: 'English description',
        tips_en: 'English tips',
      })
      const fetchAllPages = vi.fn().mockResolvedValue([row])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const [action] = await findAllActions('fr')
      const translation = await findActionTranslation(action.id, 'en')
      expect(translation).toMatchObject({
        title: 'English title',
        longDescription: 'English description',
        tips: 'English tips',
      })
    })

    it('creates the optional English fields', async () => {
      const row = buildNotionRow({
        front_title_en: 'English title',
        slug_en: 'english-slug',
        long_description_en: 'English description',
        short_description_en: 'English short description',
        media_en:
          '<script data-name="impact-co2" src="https://impactco2.fr/iframe.js" data-type="transport" data-search="?theme=default&language=en&km=10"></script>',
        media_title_en: 'English media title',
        tips_en: 'English tips',
        financial_incentives_en: 'English financial incentives',
        further_explore_en: 'English further explore',
        seo_title_en: 'English seo title',
        seo_description_en: 'English seo description',
        seo_json_ld_en: '{"@context": "https://schema.org","@graph": []}',
      })
      const fetchAllPages = vi.fn().mockResolvedValue([row])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const [action] = await findAllActions('fr')
      expect(await findEnglishTranslation(action.id)).toMatchObject({
        title: 'English title',
        slug: 'english-slug',
        longDescription: 'English description',
        description: 'English short description',
        media: {
          type: 'impact_co2',
          title: 'English media title',
          data: { type: 'transport', options: { km: '10' } },
        },
        tips: 'English tips',
        financialIncentives: 'English financial incentives',
        furtherExplore: 'English further explore',
        seoMetadata: {
          title: 'English seo title',
          description: 'English seo description',
          jsonLd: { '@context': 'https://schema.org', '@graph': [] },
        },
      })
    })

    it('creates an English translation with none of the optional fields', async () => {
      const row = buildNotionRow({
        front_title_en: 'English title',
        slug_en: 'english-slug',
        long_description_en: 'English description',
      })
      const fetchAllPages = vi.fn().mockResolvedValue([row])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const [action] = await findAllActions('fr')
      expect(await findEnglishTranslation(action.id)).toMatchObject({
        title: 'English title',
        description: null,
        media: null,
        tips: null,
        financialIncentives: null,
        furtherExplore: null,
        seoMetadata: { title: null, description: null, jsonLd: null },
      })
    })

    it('updates the optional English fields, and clears the ones Notion emptied', async () => {
      const row = buildNotionRow({
        slug: 'my-slug',
        front_title_en: 'English title',
        slug_en: 'english-slug',
        long_description_en: 'English description',
        short_description_en: 'English short description',
        media_en:
          '<script data-name="impact-co2" src="https://impactco2.fr/iframe.js" data-type="transport" data-search="?theme=default&language=en&km=10"></script>',
        media_title_en: 'English media title',
        tips_en: 'English tips',
        financial_incentives_en: 'English financial incentives',
        further_explore_en: 'English further explore',
        seo_title_en: 'English seo title',
        seo_description_en: 'English seo description',
        seo_json_ld_en: '{"@context": "https://schema.org","@graph": []}',
      })
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([row]),
        actionDatabaseId,
      })

      const updatedRow = {
        ...row,
        short_description_en: 'Updated English short description',
        media_en:
          '<script data-name="impact-co2" src="https://impactco2.fr/iframe.js" data-type="chauffage" data-search="?theme=default&language=en"></script>',
        media_title_en: 'Updated English media title',
        tips_en: 'Updated English tips',
        financial_incentives_en: '',
        further_explore_en: '',
        seo_title_en: 'Updated English seo title',
        seo_description_en: '',
        seo_json_ld_en: '',
      }
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([updatedRow]),
        actionDatabaseId,
      })

      const [action] = await findAllActions('fr')
      const translation = await findEnglishTranslation(action.id)
      expect(translation).toMatchObject({
        description: 'Updated English short description',
        tips: 'Updated English tips',
        financialIncentives: null,
        furtherExplore: null,
        seoMetadata: {
          title: 'Updated English seo title',
          description: null,
          jsonLd: null,
        },
      })
      // the media is fully replaced, the previous `km` option is gone
      expect(translation?.media).toEqual({
        type: 'impact_co2',
        title: 'Updated English media title',
        data: { type: 'chauffage' },
      })
    })

    it('does not create an English translation when some of the required fields is missing, and warns', async () => {
      const warnSpy = vi.spyOn(logger, 'warn')
      const row = buildNotionRow({
        front_title_en: 'English title',
        slug_en: 'english-slug',
        long_description_en: undefined,
      })
      const fetchAllPages = vi.fn().mockResolvedValue([row])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const [action] = await findAllActions('fr')
      expect(await findActionTranslation(action.id, 'en')).toBeNull()
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('partial English translation'),
        expect.objectContaining({
          missing: 'front_title_en, slug_en',
        })
      )
    })

    it('does not create an English translation all required fields are missing', async () => {
      const row = buildNotionRow()
      const fetchAllPages = vi.fn().mockResolvedValue([row])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const [action] = await findAllActions('fr')
      expect(await findActionTranslation(action.id, 'en')).toBeNull()
    })

    it('updates an existing English translation on subsequent syncs (upsert, not duplicate)', async () => {
      const row = buildNotionRow({
        slug: 'my-slug',
        front_title_en: 'First English title',
        slug_en: 'english-slug',
        long_description_en: 'First English description',
      })
      const fetchAllPages = vi.fn().mockResolvedValue([row])
      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const updatedRow = {
        ...row,
        front_title_en: 'Second English title',
        long_description_en: 'Second English description',
      }
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([updatedRow]),
        actionDatabaseId,
      })

      const [action] = await findAllActions('fr')
      const translations = await prisma.actionTranslation.findMany({
        where: { actionId: action.id, locale: 'en' },
      })
      expect(translations).toHaveLength(1)
      expect(translations[0]).toMatchObject({
        title: 'Second English title',
        longDescription: 'Second English description',
      })
    })

    it('deletes the English translation when Notion clears the _en fields', async () => {
      const row = buildNotionRow({
        slug: 'my-slug',
        front_title_en: 'English title',
        slug_en: 'english-slug',
        long_description_en: 'English description',
      })
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([row]),
        actionDatabaseId,
      })
      const [createdAction] = await findAllActions('fr')
      expect(await findActionTranslation(createdAction.id, 'en')).not.toBeNull()

      const clearedRow = {
        ...row,
        front_title_en: '',
        slug_en: '',
        long_description_en: '',
      }
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([clearedRow]),
        actionDatabaseId,
      })

      const [action] = await findAllActions('fr')
      expect(await findActionTranslation(action.id, 'en')).toBeNull()
      // French translation is untouched
      expect(await findActionTranslation(action.id, 'fr')).not.toBeNull()
    })

    it('only deletes the English translation when all required fields are missing, not when it is merely partial', async () => {
      const warnSpy = vi.spyOn(logger, 'warn')
      const row = buildNotionRow({
        slug: 'my-slug',
        front_title_en: 'English title',
        slug_en: 'english-slug',
        long_description_en: 'English description',
      })
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([row]),
        actionDatabaseId,
      })
      const [createdAction] = await findAllActions('fr')
      const original = await findActionTranslation(createdAction.id, 'en')
      expect(original).not.toBeNull()

      const partiallyClearedRow = {
        ...row,
        long_description_en: '',
      }
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([partiallyClearedRow]),
        actionDatabaseId,
      })

      const [action] = await findAllActions('fr')
      expect(await findActionTranslation(action.id, 'en')).toEqual(original)
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('partial English translation'),
        expect.objectContaining({
          missing: 'front_title_en, slug_en',
        })
      )
    })

    it('does not delete the French or English translations when the row fails schema validation', async () => {
      const row = buildNotionRow({
        slug: 'my-slug',
        front_title_en: 'English title',
        slug_en: 'english-slug',
        long_description_en: 'English description',
      })
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([row]),
        actionDatabaseId,
      })
      const [createdAction] = await findAllActions('fr')
      const [originalFr, originalEn] = await Promise.all([
        findActionTranslation(createdAction.id, 'fr'),
        findActionTranslation(createdAction.id, 'en'),
      ])
      expect(originalFr).not.toBeNull()
      expect(originalEn).not.toBeNull()

      // media_fr fails schema validation, invalidating the whole row
      const rowWithInvalidFrenchMedia = {
        ...row,
        media_fr: 'not a valid impact co2 script',
      }
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([rowWithInvalidFrenchMedia]),
        actionDatabaseId,
      })

      let [action] = await findAllActions('fr')
      expect(await findActionTranslation(action.id, 'fr')).toEqual(originalFr)
      expect(await findActionTranslation(action.id, 'en')).toEqual(originalEn)

      // media_en fails schema validation, invalidating the whole row
      const rowWithInvalidEnglishMedia = {
        ...row,
        media_en: 'not a valid impact co2 script',
      }
      await syncNotionActions({
        fetchAllPages: vi.fn().mockResolvedValue([rowWithInvalidEnglishMedia]),
        actionDatabaseId,
      })
      ;[action] = await findAllActions('fr')
      expect(await findActionTranslation(action.id, 'fr')).toEqual(originalFr)
      expect(await findActionTranslation(action.id, 'en')).toEqual(originalEn)
    })

    it('treats rows sharing the same English slug as untranslated, and warns', async () => {
      const warnSpy = vi.spyOn(logger, 'warn')
      const row1 = buildNotionRow({
        slug: 'slug-one',
        front_title_en: 'English title one',
        slug_en: 'shared-english-slug',
        long_description_en: 'English description one',
      })
      const row2 = buildNotionRow({
        slug: 'slug-two',
        front_title_en: 'English title two',
        slug_en: 'shared-english-slug',
        long_description_en: 'English description two',
      })
      const fetchAllPages = vi.fn().mockResolvedValue([row1, row2])

      await syncNotionActions({ fetchAllPages, actionDatabaseId })

      const actions = await findAllActions('fr')
      expect(actions).toHaveLength(2)
      const results = await Promise.all(
        actions.map((action) => findActionTranslation(action.id, 'en'))
      )
      expect(results).toEqual([null, null])

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('shares its English slug'),
        expect.objectContaining({ slugEn: 'shared-english-slug' })
      )
    })
  })
})

function buildNotionRow<T extends Partial<NotionRawRow> = Record<never, never>>(
  overrides: T = {} as T
): NotionRawRow & {
  ID: string
  theme: string
  rule_id: string
  targeted: boolean
  slug: string
  tracking_id: string
  front_title_fr: string
  long_description_fr: string
} & T {
  const slug = faker.helpers
    .slugify(`${faker.lorem.words(3)}-${faker.string.uuid()}`)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
  return {
    ID: '1',
    theme: 'Alimentation',
    rule_id: faker.string.uuid(),
    targeted: faker.datatype.boolean(),
    slug,
    tracking_id: slug.replace(/-/g, '_'),
    front_title_fr: faker.lorem.words(4),
    long_description_fr: faker.lorem.paragraph(),
    ...overrides,
  }
}

function sorted<T extends { slug: string }>(arr: T[]): T[] {
  return arr.toSorted((a, b) => a.slug.localeCompare(b.slug))
}

async function findAllActionsGroupedByStatus() {
  const allActions = await findAllActions('fr', { includeDeleted: true })
  const grouped = Object.groupBy(allActions, (a) =>
    a.deletedAt ? 'deleted' : 'active'
  )
  return { active: grouped.active ?? [], deleted: grouped.deleted ?? [] }
}

function findEnglishTranslation(actionId: string) {
  return prisma.actionTranslation.findUnique({
    where: { actionId_locale: { actionId, locale: 'en' } },
    include: { seoMetadata: true },
  })
}

function findActionTranslation(actionId: string, locale: 'fr' | 'en') {
  return prisma.actionTranslation.findUnique({
    where: { actionId_locale: { actionId, locale } },
  })
}

describe('getPropertyValue', () => {
  const linkedJsonProperty = {
    type: 'rich_text',
    rich_text: [
      textSegment('{"@context": "'),
      textSegment('https://schema.org', 'https://schema.org/'),
      textSegment('", "@graph": []}'),
    ],
  } as unknown as Parameters<typeof getPropertyValue>[0]

  it('keeps URLs raw in JSON properties, so the JSON-LD stays valid', () => {
    expect(getPropertyValue(linkedJsonProperty, { asPlainText: true })).toBe(
      '{"@context": "https://schema.org", "@graph": []}'
    )
  })

  it('converts links to Markdown in text properties', () => {
    expect(getPropertyValue(linkedJsonProperty)).toBe(
      '{"@context": "[https://schema.org](https://schema.org/)", "@graph": []}'
    )
  })
})

function textSegment(content: string, link?: string) {
  return {
    type: 'text',
    text: { content, link: link ? { url: link } : null },
    annotations: {
      bold: false,
      italic: false,
      strikethrough: false,
      underline: false,
      code: false,
      color: 'default',
    },
    plain_text: content,
    href: link ?? null,
  }
}
