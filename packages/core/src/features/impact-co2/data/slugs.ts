/**
 * The Impact CO₂ thematique holding each slug the footprint source catalogue
 * uses: the API serves values per thematique only.
 */
export const THEMATIQUE_BY_SLUG = {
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

export type ImpactCo2Slug = keyof typeof THEMATIQUE_BY_SLUG

export type ImpactCo2Thematique = (typeof THEMATIQUE_BY_SLUG)[ImpactCo2Slug]
