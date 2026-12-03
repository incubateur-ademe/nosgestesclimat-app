import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type {
  Category,
  ComputedResultsMetric,
} from '../validators/computed-results.schema.ts'

/** The public rule each key of a `computedResults` metric is read from. */
interface MetricRuleNames {
  bilan: DottedName
  categories: Record<Category, DottedName>
  subcategories: Record<string, DottedName>
}

const CATEGORY_RULE_NAMES: Record<Category, DottedName> = {
  alimentation: 'alimentation',
  transport: 'transport',
  logement: 'logement',
  divers: 'divers',
  'services sociétaux': 'services sociétaux',
}

/**
 * The subcategories of every model region: the rules each category of the
 * `bilan` sums, keyed by full dotted name as the site stores them. A region
 * holds a subset of them: e.g. no `transport . train` in GF, GP, MQ, PF, RE
 * and YT, no `services sociétaux . services publics` in CA and TN.
 */
const SUBCATEGORY_RULE_NAMES: Record<string, DottedName> = {
  'logement . construction': 'logement . construction',
  'logement . chauffage': 'logement . chauffage',
  'logement . climatisation': 'logement . climatisation',
  'logement . électricité': 'logement . électricité',
  'logement . piscine': 'logement . piscine',
  'logement . extérieur': 'logement . extérieur',
  'logement . vacances': 'logement . vacances',
  'transport . voiture': 'transport . voiture',
  'transport . avion': 'transport . avion',
  'transport . deux roues': 'transport . deux roues',
  'transport . mobilité douce': 'transport . mobilité douce',
  'transport . transports commun': 'transport . transports commun',
  'transport . train': 'transport . train',
  'transport . ferry': 'transport . ferry',
  'transport . vacances': 'transport . vacances',
  'alimentation . repas': 'alimentation . repas',
  'alimentation . boisson': 'alimentation . boisson',
  'alimentation . déchets': 'alimentation . déchets',
  'divers . animaux domestiques': 'divers . animaux domestiques',
  'divers . loisirs': 'divers . loisirs',
  'divers . numérique': 'divers . numérique',
  'divers . électroménager': 'divers . électroménager',
  'divers . ameublement': 'divers . ameublement',
  'divers . textile': 'divers . textile',
  'divers . produits consommables': 'divers . produits consommables',
  'divers . tabac': 'divers . tabac',
  'divers . autres produits': 'divers . autres produits',
  'services sociétaux . services publics':
    'services sociétaux . services publics',
  'services sociétaux . services marchands':
    'services sociétaux . services marchands',
}

/**
 * Each `computedResults` key, at every level, mapped to the name of the public
 * rule whose evaluation it is read from, per metric. Hardcoded so that no
 * model is loaded to aggregate rule evaluations.
 *
 * The carbone subcategories are those of every region: only the ones the
 * simulation's stored column holds are aggregated. The eau subcategories are
 * all aggregated.
 */
export const COMPUTED_RESULTS_RULE_NAMES: Record<
  ComputedResultsMetric,
  MetricRuleNames
> = {
  carbone: {
    bilan: 'bilan',
    categories: CATEGORY_RULE_NAMES,
    subcategories: SUBCATEGORY_RULE_NAMES,
  },
  eau: {
    bilan: 'bilan',
    categories: CATEGORY_RULE_NAMES,
    subcategories: SUBCATEGORY_RULE_NAMES,
  },
}
