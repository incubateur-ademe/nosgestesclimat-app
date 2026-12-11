import type { Transaction } from '../../../lib/transaction.ts'
import { prisma } from '../../../prisma/client.ts'
import type { ActionChoice } from '../../../prisma/generated/client.ts'
import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import { themesById } from '../data/themes/index.ts'
import type {
  Action,
  NewAction,
  PersonalizedAction,
  UpdatedAction,
} from '../types/action.ts'
import {
  mapAction,
  mapNewActionToPrisma,
  mapPersonalizedAction,
  mapUpdatedActionToPrisma,
} from './action.mapper.ts'

const defaultLocale = 'fr' satisfies ISOSupportedLanguage

const getVisibleFilter = () => {
  const now = new Date()
  return {
    AND: [
      {
        OR: [{ deletedAt: null }, { deletedAt: { gt: now } }],
      },
      {
        publishedAt: { not: null, lte: now },
      },
    ],
  }
}

export const findAllActions = async (
  locale: ISOSupportedLanguage,
  { includeDeleted = false }: { includeDeleted?: boolean } = {}
): Promise<Action[]> => {
  const dbActions = await prisma.action.findMany({
    where: includeDeleted ? undefined : { deletedAt: null },
    include: {
      translations: { where: { locale }, include: { seoMetadata: true } },
    },
  })

  return dbActions
    .filter((dbAction) => dbAction.translations.length > 0)
    .map((dbAction) => {
      const theme = themesById[dbAction.themeId]
      return mapAction(dbAction, dbAction.translations[0], theme)
    })
}

/**
 * Published and scheduled actions, drafts excluded: a draft may carry a rule
 * id the model no longer has.
 */
export const findActionRuleIds = async ({
  session = prisma,
}: { session?: Transaction } = {}): Promise<
  { id: string; ruleId: string }[]
> => {
  return session.action.findMany({
    where: { deletedAt: null, publishedAt: { not: null } },
    select: { id: true, ruleId: true },
  })
}

export const findVisibleActions = async (
  locale: ISOSupportedLanguage,
  {
    orderBy,
    fallbackToDefaultLocale = false,
    themeId,
    actionIds,
    applicableInSimulationId,
  }: {
    orderBy?: { title?: 'asc' | 'desc' }
    /**
     * When true, actions missing a translation for `locale` fall back to their
     * french content instead of being hidden.
     */
    fallbackToDefaultLocale?: boolean
    /** When set, only the actions belonging to that theme are returned. */
    themeId?: string
    /** When set, only the actions with these ids are returned. */
    actionIds?: string[]
    /**
     * When set, only the actions assessed as applicable for this simulation
     * are returned.
     */
    applicableInSimulationId?: string
  }
): Promise<Action[]> => {
  const locales = fallbackToDefaultLocale
    ? { in: [locale, defaultLocale] }
    : locale
  const dbActions = await prisma.action.findMany({
    where: {
      ...getVisibleFilter(),
      ...(themeId ? { themeId } : {}),
      ...(actionIds ? { id: { in: actionIds } } : {}),
      ...(applicableInSimulationId
        ? {
            assessments: {
              some: {
                simulationId: applicableInSimulationId,
                applicable: true,
              },
            },
          }
        : {}),
    },
    include: {
      translations: {
        where: { locale: locales },
        include: { seoMetadata: true },
      },
    },
  })

  const actions = dbActions.flatMap((dbAction) => {
    const translation = fallbackToDefaultLocale
      ? (dbAction.translations.find((t) => t.locale === locale) ??
        dbAction.translations.find((t) => t.locale === defaultLocale))
      : dbAction.translations[0]
    if (!translation) return []
    const theme = themesById[dbAction.themeId]
    return mapAction(dbAction, translation, theme)
  })

  if (orderBy?.title) {
    actions.sort((a, b) =>
      orderBy.title === 'desc'
        ? b.title.localeCompare(a.title, locale)
        : a.title.localeCompare(b.title, locale)
    )
  }

  return actions
}

export const findVisibleActionSlugs = async (
  locale: ISOSupportedLanguage
): Promise<{ slug: string; themeSlug: string; updatedAt: Date }[]> => {
  const dbActions = await prisma.action.findMany({
    where: getVisibleFilter(),
    select: {
      themeId: true,
      translations: {
        where: { locale },
        select: { slug: true, updatedAt: true },
      },
    },
  })

  return dbActions
    .filter((dbAction) => dbAction.translations.length > 0)
    .map((dbAction) => {
      const theme = themesById[dbAction.themeId]
      return {
        slug: dbAction.translations[0].slug,
        themeSlug: locale === 'en' ? theme.slugEn : theme.slug,
        updatedAt: dbAction.translations[0].updatedAt,
      }
    })
}

export const findVisibleActionBySlug = async (
  slug: string,
  locale: ISOSupportedLanguage
): Promise<Action | null> => {
  const dbAction = await prisma.action.findFirst({
    where: {
      ...getVisibleFilter(),
      translations: { some: { locale, slug } },
    },
    include: {
      translations: { where: { locale }, include: { seoMetadata: true } },
    },
  })

  if (!dbAction) {
    return null
  }

  const translation = dbAction.translations[0]
  if (!translation) {
    return null
  }

  const theme = themesById[dbAction.themeId]
  return mapAction(dbAction, translation, theme)
}

export const findVisibleActionAlternateLocalesBySlug = async (
  slug: string
): Promise<
  Partial<
    Record<ISOSupportedLanguage, { actionSlug: string; themeSlug: string }>
  >
> => {
  const dbAction = await prisma.action.findFirst({
    where: {
      ...getVisibleFilter(),
      // The slug is matched against every locale so callers can resolve an
      // action from any language
      translations: { some: { slug } },
    },
    select: {
      themeId: true,
      translations: { select: { locale: true, slug: true } },
    },
  })

  if (!dbAction) {
    return {}
  }

  const theme = themesById[dbAction.themeId]

  return Object.fromEntries(
    dbAction.translations.map((translation) => [
      translation.locale,
      {
        actionSlug: translation.slug,
        themeSlug: translation.locale === 'en' ? theme.slugEn : theme.slug,
      },
    ])
  ) as Partial<
    Record<ISOSupportedLanguage, { actionSlug: string; themeSlug: string }>
  >
}

export const createManyActions = async (
  actions: NewAction[]
): Promise<void> => {
  // Prisma does not support nested writes in createMany
  await prisma.$transaction(
    actions.map((action) =>
      prisma.action.create({ data: mapNewActionToPrisma(action) })
    )
  )
}

export const updateAction = async (
  id: string,
  data: UpdatedAction
): Promise<void> => {
  await prisma.action.update({
    where: { id },
    data: mapUpdatedActionToPrisma(id, data),
  })
}

export const deleteManyActions = async (ids: string[]): Promise<number> => {
  const now = new Date()
  const result = await prisma.action.updateMany({
    where: {
      id: { in: ids },
    },
    data: { deletedAt: now },
  })

  return result.count
}

export const findVisiblePersonalizedActionBySlug = async ({
  slug,
  locale,
  simulationId,
  userId,
}: {
  slug: string
  locale: ISOSupportedLanguage
  /** Assessments are read for this simulation, `undefined` for none. */
  simulationId: string | undefined
  userId: string | undefined
}): Promise<PersonalizedAction | null> => {
  const action = await findVisibleActionBySlug(slug, locale)

  if (!action) return null
  if (!simulationId)
    return mapPersonalizedAction({
      action,
      assessment: null,
      actionChoice: null,
    })

  const assessment = await prisma.actionAssessment.findUnique({
    where: {
      simulationId_actionId: {
        actionId: action.id,
        simulationId,
      },
    },
  })

  let actionChoice = null
  if (userId) {
    actionChoice = await prisma.actionChoice.findUnique({
      where: {
        userId_actionId: {
          actionId: action.id,
          userId,
        },
      },
    })
  }

  return mapPersonalizedAction({ action, assessment, actionChoice })
}

const personalizeActions = async (
  actions: Action[],
  /** Assessments are read for this simulation, `undefined` for none. */
  simulationId: string | undefined,
  userId: string | undefined
): Promise<PersonalizedAction[]> => {
  if (actions.length === 0) return []
  if (!simulationId)
    return actions.map((action) =>
      mapPersonalizedAction({ action, assessment: null, actionChoice: null })
    )

  const actionsIds = actions.map((a) => a.id)

  const [assessments, actionChoices] = await Promise.all([
    prisma.actionAssessment.findMany({
      where: {
        actionId: { in: actionsIds },
        simulationId,
      },
    }),
    userId
      ? prisma.actionChoice.findMany({
          where: {
            actionId: {
              in: actionsIds,
            },
            userId,
          },
        })
      : Promise.resolve<ActionChoice[] | null>(null),
  ])

  const assessmentsByActionId = new Map(assessments.map((a) => [a.actionId, a]))

  let actionChoicesByActionId = null
  if (actionChoices) {
    actionChoicesByActionId = new Map(
      actionChoices.map((actionChoice) => [actionChoice.actionId, actionChoice])
    )
  }

  return actions.map((action) =>
    mapPersonalizedAction({
      action,
      assessment: assessmentsByActionId.get(action.id) ?? null,
      actionChoice: actionChoicesByActionId?.get(action.id) ?? null,
    })
  )
}

export const findAllVisiblePersonalizedActions = async ({
  simulationId,
  userId,
  locale,
  themeId,
  fallbackToDefaultLocale,
}: {
  /** Assessments are read for this simulation, `undefined` for none. */
  simulationId: string | undefined
  userId: string | undefined
  locale: ISOSupportedLanguage
  themeId?: string
  fallbackToDefaultLocale?: boolean
}): Promise<PersonalizedAction[]> => {
  const actions = await findVisibleActions(locale, {
    fallbackToDefaultLocale,
    themeId,
  })

  return personalizeActions(actions, simulationId, userId)
}

/**
 * The actions assessed as applicable for the simulation, with their
 * assessments and choices.
 *
 * Only the applicable actions are loaded: the filter is applied at the
 * database level.
 */
export const findVisibleApplicablePersonalizedActions = async ({
  simulationId,
  userId,
  locale,
  fallbackToDefaultLocale,
}: {
  /** Assessments are read for this simulation. */
  simulationId: string
  userId: string | undefined
  locale: ISOSupportedLanguage
  fallbackToDefaultLocale?: boolean
}): Promise<PersonalizedAction[]> => {
  const actions = await findVisibleActions(locale, {
    fallbackToDefaultLocale,
    applicableInSimulationId: simulationId,
  })

  return personalizeActions(actions, simulationId, userId)
}

/**
 * The actions the user committed to, with their assessments and choices.
 *
 * Only the committed actions are loaded: the filter is applied at the
 * database level.
 */
export const findAllVisibleCommittedPersonalizedActions = async ({
  simulationId,
  userId,
  locale,
  fallbackToDefaultLocale,
}: {
  /** Assessments are read for this simulation. */
  simulationId: string
  userId: string
  locale: ISOSupportedLanguage
  fallbackToDefaultLocale?: boolean
}): Promise<PersonalizedAction[]> => {
  const committedActionIds = await prisma.actionChoice
    .findMany({
      where: { userId, type: 'committed' },
      select: { actionId: true },
    })
    .then((choices) => choices.map((choice) => choice.actionId))

  const actions = await findVisibleActions(locale, {
    fallbackToDefaultLocale,
    actionIds: committedActionIds,
  })

  return personalizeActions(actions, simulationId, userId)
}
