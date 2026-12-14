import type { Prisma } from '../../../prisma/generated/client.ts'
import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import type {
  Action,
  ActionChoice,
  ActionChoiceType,
  ActionEvaluation,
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
  ruleId: string
  ruleIdV2: number | null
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
  ruleIdV2: dbAction.ruleIdV2,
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
  ruleId: action.ruleId,
  rule:
    action.ruleIdV2 === null ? undefined : { connect: { id: action.ruleIdV2 } },
  themeId: action.themeId,
  targeted: action.targeted,
  publishedAt: action.publishedAt,
  deletedAt: action.deletedAt,
  translations: mapActionTranslationsToPrismaCreate(action.translations),
})

/** `undefined` keeps the action's rule, `null` unlinks it, an id links it. */
const mapUpdatedActionRuleToPrisma = (
  ruleIdV2: number | null | undefined
): Prisma.ActionUpdateInput['rule'] => {
  if (ruleIdV2 === undefined) return undefined
  if (ruleIdV2 === null) return { disconnect: true }
  return { connect: { id: ruleIdV2 } }
}

export const mapUpdatedActionToPrisma = (
  id: string,
  data: UpdatedAction
): Prisma.ActionUpdateInput => ({
  trackingId: data.trackingId,
  ruleId: data.ruleId,
  rule: mapUpdatedActionRuleToPrisma(data.ruleIdV2),
  themeId: data.themeId,
  targeted: data.targeted,
  publishedAt: data.publishedAt,
  deletedAt: data.deletedAt,
  translations: mapActionTranslationsToPrismaUpdate(id, data.translations),
})

export const mapPersonalizedAction = ({
  action,
  assessment,
  actionChoice,
}: {
  action: Action
  assessment: Prisma.ActionAssessmentModel | null
  actionChoice: Prisma.ActionChoiceModel | null
}): PersonalizedAction => ({
  ...action,
  assessment: assessment ? mapAssessment(assessment) : null,
  choice: actionChoice ? mapActionChoice(actionChoice) : null,
})

const mapAssessment = (
  dbAssessment: Prisma.ActionAssessmentModel
): ActionEvaluation => {
  if (dbAssessment.applicable === true) {
    return { applicable: true, impact: dbAssessment.impact ?? undefined }
  }
  return { applicable: dbAssessment.applicable ?? undefined, impact: undefined }
}

const mapActionChoice = (
  dbActionChoice: Prisma.ActionChoiceModel
): Pick<ActionChoice, 'type' | 'chosenAt'> => ({
  // The database enum still holds 'rejected', not implemented in the domain yet
  type: dbActionChoice.type as ActionChoiceType,
  chosenAt: dbActionChoice.chosenAt,
})
