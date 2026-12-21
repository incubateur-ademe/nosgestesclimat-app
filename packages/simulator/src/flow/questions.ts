import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { orderedTestCategories } from '../model/categories.ts'
import type { QuestionSelection } from '../simulator/questions/questionSelection.ts'
import type { SimulationStatus } from './status.ts'

/** Target rules evaluated by the NGC simulator: the footprint plus the two profile questions. */
export const NGC_TARGET_RULES: readonly DottedName[] = [
  'bilan',
  'logement . lieu de vie',
  'profil . âge',
]

/** Ordered namespaces of the essential's question selection, profile last. */
export const MAJOR_QUESTION_NAMESPACES: readonly DottedName[] = [
  'logement . type',
  'logement . lieu de vie',
  'logement . surface',
  'logement . habitants',
  'logement . âge',
  'logement . chauffage . mode',
  'logement . chauffage . principal',
  'logement . chauffage . collectif',
  'logement . chauffage . appoint',
  'logement . chauffage . bois . système',
  'logement . chauffage . saisie précision consommation',
  'logement . chauffage',
  'logement . climatisation',
  'logement . électricité',
  'alimentation . déjeuner et dîner',
  'alimentation . petit déjeuner',
  'transport . voiture',
  'transport . voiture . thermique . consommation aux 100',
  'transport . avion',
  'transport . deux roues',
  'divers . numérique . appareils',
  'divers . ameublement . préservation',
  'divers . textile . volume',
  'divers . textile . qualité',
  'profil . âge',
]

/** Minor questions across test categories, excluding all major namespaces. */
export const MINOR_QUESTION_SELECTION: QuestionSelection = {
  namespaces: orderedTestCategories,
  exclude: MAJOR_QUESTION_NAMESPACES,
}

/** Question selection matching the simulation's current answering phase. */
export function getQuestionSelectionForStatus(
  status: SimulationStatus
): QuestionSelection {
  return status === 'answering_minor_questions'
    ? MINOR_QUESTION_SELECTION
    : MAJOR_QUESTION_NAMESPACES
}
