import type { Prisma } from '../../../prisma/generated/client.ts'
import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import type {
  Action,
  ActionAssessment,
  ActionChoice,
  ActionChoiceType,
  NewAction,
  PersonalizedAction,
  UpdatedAction,
} from '../types/action.ts'
import type { ThemeRow } from '../types/theme.ts'
import {
  mapActionTranslationsToPrismaCreate,
  mapActionTranslationsToPrismaUpdate,
} from './action-translation.mapper.ts'
import { mapSeoMetadata } from './seo-metadata.mapper.ts'

interface DbActionIdentity {
  id: string
  trackingId: string
  ruleId: number
  targeted: boolean | null
  publishedAt: Date | null
  deletedAt: Date | null
}

interface DbActionTranslationWithSeoMetadata
  extends Prisma.ActionTranslationModel {
  seoMetadata: Prisma.SeoMetadataModel | null
}

export const mapAction = (
  dbAction: DbActionIdentity,
  translation: DbActionTranslationWithSeoMetadata,
  theme: ThemeRow
): Action => ({
  id: dbAction.id,
  title: translation.title,
  slug: translation.slug,
  trackingId: dbAction.trackingId,
  language: translation.locale as ISOSupportedLanguage,
  description: translation.description ?? undefined,
  longDescription: translation.longDescription,
  theme: {
    id: theme.id,
    key: theme.key,
    slug: translation.locale === 'en' ? theme.slugEn : theme.slug,
    trackingId: theme.trackingId,
    title: translation.locale === 'en' ? theme.titleEn : theme.title,
    emoji: theme.emoji,
  },
  ruleId: dbAction.ruleId,
  targeted: dbAction.targeted ?? undefined,
  media: translation.media
    ? (translation.media as unknown as Action['media'])
    : undefined,
  tips: translation.tips ?? undefined,
  financialIncentives: translation.financialIncentives ?? undefined,
  furtherExplore: translation.furtherExplore ?? undefined,
  metadata: mapSeoMetadata(translation.seoMetadata),
  publishedAt: dbAction.publishedAt,
  deletedAt: dbAction.deletedAt,
})

export const mapNewActionToPrisma = (
  action: NewAction
): Prisma.ActionCreateInput => ({
  trackingId: action.trackingId,
  rule: { connect: { id: action.ruleId } },
  themeId: action.themeId,
  targeted: action.targeted,
  publishedAt: action.publishedAt,
  deletedAt: action.deletedAt,
  translations: mapActionTranslationsToPrismaCreate(action.translations),
})

export const mapUpdatedActionToPrisma = (
  id: string,
  data: UpdatedAction
): Prisma.ActionUpdateInput => ({
  trackingId: data.trackingId,
  rule:
    data.ruleId === undefined ? undefined : { connect: { id: data.ruleId } },
  themeId: data.themeId,
  targeted: data.targeted,
  publishedAt: data.publishedAt,
  deletedAt: data.deletedAt,
  translations: mapActionTranslationsToPrismaUpdate(id, data.translations),
})

export const mapPersonalizedAction = ({
  action,
  ruleEvaluation,
  actionChoice,
}: {
  action: Action
  ruleEvaluation: Prisma.RuleEvaluationModel | null
  actionChoice: Prisma.ActionChoiceModel | null
}): PersonalizedAction => ({
  ...action,
  assessment: ruleEvaluation ? mapActionAssessment(ruleEvaluation) : null,
  choice: actionChoice ? mapActionChoice(actionChoice) : null,
})

/**
 * What the evaluation of an action's rule says about the action: its number
 * value is the impact. An applicable rule without a number value, or whose
 * number value is 0, has no impact.
 */
const mapActionAssessment = (
  dbRuleEvaluation: Prisma.RuleEvaluationModel
): ActionAssessment => {
  if (dbRuleEvaluation.applicable === true) {
    const { valueNumber } = dbRuleEvaluation

    return {
      applicable: true,
      impact:
        valueNumber === null || valueNumber === 0 ? undefined : valueNumber,
    }
  }

  if (dbRuleEvaluation.applicable === false) {
    return { applicable: false, impact: undefined }
  }

  return { applicable: undefined, impact: undefined }
}

const mapActionChoice = (
  dbActionChoice: Prisma.ActionChoiceModel
): Pick<ActionChoice, 'type' | 'chosenAt'> => ({
  // The database enum still holds 'rejected', not implemented in the domain yet
  type: dbActionChoice.type as ActionChoiceType,
  chosenAt: dbActionChoice.chosenAt,
})
