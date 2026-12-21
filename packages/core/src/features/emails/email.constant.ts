import type { ISOSupportedLanguage } from '../geo/types/language.ts'

type ValueOf<T> = T[keyof T]

export const Attributes = {
  NUMBER_CREATED_GROUPS_WITH_ONE_PARTICIPANT:
    'NUMBER_CREATED_GROUPS_WITH_ONE_PARTICIPANT',
  LAST_SIMULATION_ALIMENTATION_FOOTPRINT:
    'LAST_SIMULATION_ALIMENTATION_FOOTPRINT',
  LAST_SIMULATION_TRANSPORTS_FOOTPRINT: 'LAST_SIMULATION_TRANSPORTS_FOOTPRINT',
  LAST_SIMULATION_LOGEMENT_FOOTPRINT: 'LAST_SIMULATION_LOGEMENT_FOOTPRINT',
  LAST_SIMULATION_SERVICES_FOOTPRINT: 'LAST_SIMULATION_SERVICES_FOOTPRINT',
  LAST_SIMULATION_DIVERS_FOOTPRINT: 'LAST_SIMULATION_DIVERS_FOOTPRINT',
  LAST_SIMULATION_BILAN_FOOTPRINT: 'LAST_SIMULATION_BILAN_FOOTPRINT',
  LAST_POLL_PARTICIPANTS_NUMBER: 'LAST_POLL_PARTICIPANTS_NUMBER',
  LAST_SIMULATION_BILAN_WATER: 'LAST_SIMULATION_BILAN_WATER',
  LAST_GROUP_CREATION_DATE: 'LAST_GROUP_CREATION_DATE',
  IS_ORGANISATION_ADMIN: 'IS_ORGANISATION_ADMIN',
  NUMBER_CREATED_GROUPS: 'NUMBER_CREATED_GROUPS',
  NUMBER_ORGANISATION_CREATED_POLLS: 'NUMBER_ORGANISATION_CREATED_POLLS',
  NUMBER_ORGANISATION_COMPLETED_SIMULATIONS:
    'NUMBER_ORGANISATION_COMPLETED_SIMULATIONS',
  LAST_SIMULATION_DATE: 'LAST_SIMULATION_DATE',
  LAST_ORGANISATION_SIMULATION_DATE: 'LAST_ORGANISATION_SIMULATION_DATE',
  ORGANISATION_NAME: 'ORGANISATION_NAME',
  ORGANISATION_SLUG: 'ORGANISATION_SLUG',
  ORGANISATION_TYPE: 'ORGANISATION_TYPE',
  USER_ID: 'USER_ID',
  PRENOM: 'PRENOM',
  /** Language of the user's last interaction with the app ('fr' or 'en'), used to target emails and automations */
  LANGUAGE: 'LANGUAGE',
  OPT_IN: 'OPT_IN',
} as const

export type Attributes = ValueOf<typeof Attributes>

export const ListIds = {
  MAIN_NEWSLETTER: 22,
  ORGANISATIONS: 27,
  GROUP_CREATED: 29,
  GROUP_JOINED: 30,
  TRANSPORT_NEWSLETTER: 32,
  LOGEMENT_NEWSLETTER: 36,
  CONSO_NEWSLETTER: 40,
  ALIMENTATION_NEWSLETTER: 41,
  CITOYENS_NEWSLETTER: 42,
} as const

export type ListIds = ValueOf<typeof ListIds>

/** The lists a contact is on by its own choice, independently of any account. */
export const AllNewsletters = [
  ListIds.MAIN_NEWSLETTER,
  ListIds.LOGEMENT_NEWSLETTER,
  ListIds.TRANSPORT_NEWSLETTER,
  ListIds.CONSO_NEWSLETTER,
  ListIds.ALIMENTATION_NEWSLETTER,
  ListIds.CITOYENS_NEWSLETTER,
] as const

export const isNewsletterList = (listId: number) =>
  (AllNewsletters as readonly number[]).includes(listId)

const FrTemplateIds = {
  SIMULATION_COMPLETED: 55,
  GROUP_CREATED: 57,
  GROUP_JOINED: 58,
  VERIFICATION_CODE: 66,
  ORGANISATION_CREATED: 70,
  ORGANISATION_JOINED: 122,
  POLL_CREATED: 126,
  SIMULATION_IN_PROGRESS: 102,
  API_VERIFICATION_CODE: 116,
  NEWSLETTER_CONFIRMATION: 118,
  SIGN_UP: 137,
  SIGN_UP_SIMULATION_COMPLETED: 138,
  RETENTION_NOTICE: 194,
  FINAL_RETENTION_NOTICE: 195,
} as const

type FrTemplateIds = ValueOf<typeof FrTemplateIds>

const EnTemplateIds = {
  VERIFICATION_CODE: 125,
  ORGANISATION_CREATED: 124,
  ORGANISATION_JOINED: 123,
  POLL_CREATED: 127,
  SIGN_UP: 139,
  SIGN_UP_SIMULATION_COMPLETED: 140,
  RETENTION_NOTICE: 196,
  FINAL_RETENTION_NOTICE: 197,
} as const

type EnTemplateIds = ValueOf<typeof EnTemplateIds>

export const TemplateIds = {
  en: EnTemplateIds,
  fr: FrTemplateIds,
} as const satisfies Record<ISOSupportedLanguage, unknown>

export type TemplateIds = ValueOf<typeof TemplateIds>

export type TemplateId = FrTemplateIds | EnTemplateIds

export type GroupTemplateId =
  | typeof FrTemplateIds.GROUP_CREATED
  | typeof FrTemplateIds.GROUP_JOINED

export const TRACKING_SOURCE = 'NGC'
export const TRACKING_MEDIUM = 'email-automatise'
export const TRACKING_CAMPAIGNS = {
  [FrTemplateIds.SIMULATION_COMPLETED]: 'fin-retrouver-simulation',
  [EnTemplateIds.SIGN_UP_SIMULATION_COMPLETED]: 'fin-retrouver-simulation',
  [FrTemplateIds.SIGN_UP_SIMULATION_COMPLETED]: 'fin-retrouver-simulation',
  [FrTemplateIds.SIMULATION_IN_PROGRESS]: 'pause-test-en-cours',
  [FrTemplateIds.GROUP_CREATED]: {
    GROUP_URL: 'groupe-admin-voir-classement',
    SHARE_URL: 'groupe-admin-url-partage',
    DELETE_URL: 'groupe-admin-delete',
  },
  [FrTemplateIds.GROUP_JOINED]: {
    GROUP_URL: 'groupe-invite-voir-classement',
    SHARE_URL: 'groupe-invite-url-partage',
    DELETE_URL: 'groupe-invite-delete',
  },
  [EnTemplateIds.ORGANISATION_CREATED]: 'orga-admin-creation',
  [FrTemplateIds.ORGANISATION_CREATED]: 'orga-admin-creation',
  [EnTemplateIds.ORGANISATION_JOINED]: 'orga-invite-campagne',
  [FrTemplateIds.ORGANISATION_JOINED]: 'orga-invite-campagne',
  [EnTemplateIds.POLL_CREATED]: 'poll-admin-creation',
  [FrTemplateIds.POLL_CREATED]: 'poll-admin-creation',
} as const
