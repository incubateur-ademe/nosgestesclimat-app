import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

export const AGE = 'profil . âge' satisfies DottedName
export const BREAKFAST =
  'alimentation . petit déjeuner . par jour' satisfies DottedName
export const BUS =
  'transport . transports commun . bus . présent' satisfies DottedName
export const CAR_KM = 'transport . voiture . km' satisfies DottedName
export const CAR_NOTIF =
  'transport . voiture . notif carburant' satisfies DottedName
export const CAR_NOTIF_NEVER =
  'transport . voiture . notif non utilisateur' satisfies DottedName
export const CAR_PASSENGERS =
  'transport . voiture . voyageurs' satisfies DottedName
export const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
export const DEVICES = 'divers . numérique . appareils' satisfies DottedName
export const HIDDEN_FURNITURE =
  'divers . ameublement . meubles' satisfies DottedName
export const HOUSING_TYPE = 'logement . type' satisfies DottedName
export const HOT_DRINKS = 'alimentation . boisson . chaude' satisfies DottedName
export const LIVING_PLACE = 'logement . lieu de vie' satisfies DottedName
export const MEALS =
  'alimentation . déjeuner et dîner . par semaine' satisfies DottedName
export const PHONE =
  'divers . numérique . appareils . téléphone . nombre' satisfies DottedName
export const PUBLIC_TRANSPORT =
  'transport . transports commun' satisfies DottedName
export const SURFACE = 'logement . surface' satisfies DottedName
export const TRAIN = 'transport . train . usager' satisfies DottedName
export const TV =
  'divers . numérique . appareils . TV . nombre' satisfies DottedName
export const TWO_WHEELER_USER =
  'transport . deux roues . usager' satisfies DottedName

export const q = (...names: string[]) => names as DottedName[]
export const one = (name: string) => name as DottedName
