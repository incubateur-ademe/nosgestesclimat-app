/**
 * The Impact CO₂ category holding each slug the footprint source catalogue
 * uses. The API serves values per category only: a category contains a list of
 * ecv values, one per slug. `ecv` is the API's abbreviation for "empreinte
 * carbone sur le cycle de vie" — the life-cycle carbon footprint of one unit
 * (km, meal, item…) in kg CO₂e.
 *
 * The category values are the API's own slugs, used as path segments of
 * `GET /thematiques/ecv/{category}`, so they stay in French; only this
 * module's identifiers are English.
 */
export const CATEGORY_BY_SLUG = {
  // transport
  voiturethermique: 'transport',
  voitureelectrique: 'transport',
  scooter: 'transport',
  veloelectrique: 'transport',
  metro: 'transport',
  tgv: 'transport',
  // caspratiques
  'tgv-paris-marseille': 'caspratiques',
  'tgv-paris-berlin': 'caspratiques',
  'avion-pny': 'caspratiques',
  maisonneuve: 'caspratiques',
  francais: 'caspratiques',
  'terre-voiture': 'caspratiques',
  hotel: 'caspratiques',
  camping: 'caspratiques',
  // alimentation
  repasavecduboeuf: 'alimentation',
  repasavecdupoulet: 'alimentation',
  repasvegetarien: 'alimentation',
  repasvegetalien: 'alimentation',
  saumon: 'alimentation',
  sardines: 'alimentation',
  tofu: 'alimentation',
  // others
  cafe: 'boisson',
  chauffagegaz: 'chauffage',
  pompeachaleur: 'chauffage',
  chauffageelectrique: 'chauffage',
  jeans: 'habillement',
  tshirtencoton: 'habillement',
  canapeconvertible: 'mobilier',
  smartphone: 'numerique',
  television: 'numerique',
  streamingvideo: 'usagenumerique',
} as const

export type ImpactCo2Slug = keyof typeof CATEGORY_BY_SLUG

export type ImpactCo2Category = (typeof CATEGORY_BY_SLUG)[ImpactCo2Slug]
