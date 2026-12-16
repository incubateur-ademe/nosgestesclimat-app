import {
  food,
  housing,
  misc,
  societalServices,
  transport,
} from '@nosgestesclimat/core/features/actions/data/themes/index'
import { actionFactory } from '@nosgestesclimat/core/features/actions/factories/action.factory'
import type { Action } from '@nosgestesclimat/core/features/actions/types/action'
import type { ThemeRow } from '@nosgestesclimat/core/features/actions/types/theme'
import { ruleFactory } from '@nosgestesclimat/core/features/models/factories/rule.factory'
import type { Rule } from '@nosgestesclimat/core/features/models/types/rule'
import { ruleEvaluationFactory } from '@nosgestesclimat/core/features/simulations/factories/rule-evaluation.factory'
import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'

interface CatalogueActionDefinition {
  /** Name of the model rule assessing the action. */
  ruleName: string
  slug: string
  title: string
  theme: ThemeRow
}

/**
 * The action catalogue seeded by `seedActionsCatalogue`, keyed by a short name
 * the specs refer to.
 *
 * Each action is linked to the Rule row of a real rule of the installed model,
 * so that the site worker stores its rule's evaluation for a simulation
 * completed through the UI. Titles are written for the tests: unique, and none contained in another,
 * so that they can be matched as accessible names, and free of apostrophes
 * (the site renders typographic ones).
 *
 * The public catalogue highlights three curated slugs: see
 * PUBLIC_HIGHLIGHTED_ACTIONS.
 */
export const CATALOGUE_ACTIONS = {
  reduireViande: {
    ruleName: 'actions . alimentation . réduire viande',
    slug: 'reduire-viande',
    title: 'Manger moins de viande',
    theme: food,
  },
  limiterAvion: {
    ruleName: 'actions . mobilités . limiter avion',
    slug: 'limiter-avion-toutes-distances',
    title: 'Limiter ses trajets en avion',
    theme: transport,
  },
  petitsTrajetsSansVoiture: {
    ruleName: 'actions . mobilités . petits trajets sans voiture',
    slug: 'petits-trajets-sans-voiture',
    title: 'Laisser la voiture au garage pour les petits trajets',
    theme: transport,
  },
  ecoconduite: {
    ruleName: 'actions . mobilités . écoconduite',
    slug: 'ecoconduite',
    title: 'Économiser du carburant en conduisant souplement',
    theme: transport,
  },
  vacancesEnTrain: {
    ruleName: 'actions . mobilités . vacances en train',
    slug: 'vacances-en-train',
    title: 'Partir en vacances en train',
    theme: transport,
  },
  locationVoiture: {
    ruleName: 'actions . mobilités . location voiture',
    slug: 'location-voiture',
    title: 'Louer ou partager plutôt que posséder un véhicule',
    theme: transport,
  },
  reduireBoissonsSucrees: {
    ruleName: 'actions . alimentation . réduire boissons sucrées',
    slug: 'reduire-boissons-sucrees',
    title: 'Réduire sa consommation de boissons sucrées',
    theme: food,
  },
  valoriserDechets: {
    ruleName: 'actions . alimentation . valoriser ses déchets',
    slug: 'valoriser-ses-dechets',
    title: 'Valoriser ses déchets alimentaires',
    theme: food,
  },
  reduireViandeRouge: {
    ruleName: 'actions . alimentation . réduire viande rouge',
    slug: 'reduire-viande-rouge',
    title: 'Limiter sa consommation de viande rouge',
    theme: food,
  },
  faireDurerSesObjets: {
    ruleName: 'actions . consommation . faire durer ses objets',
    slug: 'faire-durer-ses-objets',
    title: 'Entretenir et réparer ses objets',
    theme: misc,
  },
  achatReconditionne: {
    ruleName: 'actions . consommation . achat reconditionné',
    slug: 'achat-reconditionne',
    title: 'Acheter du matériel reconditionné',
    theme: misc,
  },
  engagementAssociatif: {
    ruleName: 'actions . vie quotidienne . engagement associatif',
    slug: 'engagement-associatif',
    title: 'Devenir bénévole dans une association',
    theme: societalServices,
  },
  eviterDeperditionsChaleur: {
    ruleName: 'actions . logement . eviter deperditions chaleur',
    slug: 'eviter-deperditions-chaleur',
    title: 'Éviter les déperditions de chaleur en hiver',
    theme: housing,
  },
  consommationHeuresCreuses: {
    ruleName: 'actions . logement . consommation heures creuses',
    slug: 'consommation-heures-creuses',
    title: 'Utiliser ses appareils électriques en heures creuses',
    theme: housing,
  },
} as const satisfies Record<string, CatalogueActionDefinition>

export type CatalogueActionKey = keyof typeof CATALOGUE_ACTIONS

/** Each seeded action, with the Rule row it is linked to. */
export type SeededActionsCatalogue = Record<
  CatalogueActionKey,
  { action: Action; rule: Rule }
>

/**
 * The public catalogue highlights curated slugs, in this order, whatever
 * their impact or applicability (`get-public-actions-catalogue.service.ts`).
 */
export const PUBLIC_HIGHLIGHTED_ACTIONS = [
  'limiterAvion',
  'petitsTrajetsSansVoiture',
  'reduireViande',
] as const satisfies readonly CatalogueActionKey[]

/**
 * How the worker's rule evaluations assess the catalogue for a simulation
 * answered with the model's defaults only, i.e. every question skipped (`NGCTest.skipAll`).
 * Once its computation is completed, the personalized catalogue
 * (/actions/mes-suggestions) lists the applicable actions only, sorted by
 * impact, and highlights the first three with a numeric impact.
 *
 * Derived from the installed model (@incubateur-ademe/nosgestesclimat): a
 * model upgrade may change it.
 */
export const ASSESSMENT_WITH_MODEL_DEFAULTS = {
  /** « Vos 3 actions clés », in order: the highest numeric impacts. */
  topActions: ['reduireViande', 'ecoconduite', 'faireDurerSesObjets'],
  /**
   * Applicable but not highlighted: listed in the theme sections only (the
   * top actions are listed there too). The first two have a small numeric
   * impact, the others none (« Impact non quantifiable »).
   */
  otherApplicableActions: [
    'reduireBoissonsSucrees',
    'valoriserDechets',
    'vacancesEnTrain',
    'achatReconditionne',
    'engagementAssociatif',
    'eviterDeperditionsChaleur',
    'consommationHeuresCreuses',
  ],
  /** Not applicable or not assessable: hidden from the personalized catalogue. */
  hiddenActions: [
    'limiterAvion',
    'petitsTrajetsSansVoiture',
    'locationVoiture',
    'reduireViandeRouge',
  ],
} as const satisfies Record<string, readonly CatalogueActionKey[]>

/**
 * How `seedAssessedSimulation` assesses the catalogue, through the evaluations
 * of the actions' rules the site worker would have stored: applicable or not
 * (undefined: unknown), with an impact in kg when it is quantifiable (an
 * applicable rule evaluated to 0 otherwise). Independent from the installed
 * model, unlike ASSESSMENT_WITH_MODEL_DEFAULTS.
 */
export const SEEDED_ASSESSMENTS: Record<
  CatalogueActionKey,
  { applicable?: boolean; impact?: number }
> = {
  reduireViande: { applicable: true, impact: 655 },
  ecoconduite: { applicable: true, impact: 245 },
  faireDurerSesObjets: { applicable: true, impact: 116 },
  reduireBoissonsSucrees: { applicable: true, impact: 36 },
  valoriserDechets: { applicable: true, impact: 11 },
  vacancesEnTrain: { applicable: true },
  achatReconditionne: { applicable: true },
  engagementAssociatif: { applicable: true },
  eviterDeperditionsChaleur: { applicable: true },
  consommationHeuresCreuses: { applicable: true },
  limiterAvion: {},
  petitsTrajetsSansVoiture: {},
  locationVoiture: { applicable: false },
  reduireViandeRouge: { applicable: false },
}

/**
 * Seeds a completed simulation for the user, whose computation is completed and
 * whose actions' rules are evaluated (SEEDED_ASSESSMENTS): the simulation is
 * not run through the UI, and the site worker has nothing left to compute.
 * The evaluations are stored against the rules of the seeded `catalogue`.
 */
export async function seedAssessedSimulation(
  userId: string,
  catalogue: SeededActionsCatalogue
) {
  const simulation = await simulationFactory
    .withStatus('full_result_seen')
    .params({ userId })
    .withValidComputedResults()
    .withCompletedComputation()
    .create()

  await Promise.all(
    Object.entries(SEEDED_ASSESSMENTS).map(([key, { applicable, impact }]) => {
      const evaluation = ruleEvaluationFactory.rule(
        catalogue[key as CatalogueActionKey].rule
      )
      const factory =
        applicable === true
          ? evaluation.applicable(impact ?? 0)
          : applicable === false
            ? evaluation.notApplicable()
            : evaluation.notDefined()

      return factory.create({ simulationId: simulation.id })
    })
  )
}

/**
 * Seeds the published action catalogue (CATALOGUE_ACTIONS) in the e2e
 * database, which each test starts empty.
 *
 * Only the fields the tests rely on are fixed: the factory still draws the
 * markdown sections of the detail page, and the media is left out so that no
 * page loads third-party content.
 */
export async function seedActionsCatalogue(): Promise<SeededActionsCatalogue> {
  const entries = await Promise.all(
    Object.entries(CATALOGUE_ACTIONS).map(
      async ([key, { ruleName, slug, title, theme }]) => {
        const rule = await ruleFactory.create({ name: ruleName })
        const action = await actionFactory.published().create({
          ruleId: rule.id,
          slug,
          title,
          trackingId: `action_${slug}`,
          theme: {
            id: theme.id,
            key: theme.key,
            slug: theme.slug,
            trackingId: theme.trackingId,
            title: theme.title,
            emoji: theme.emoji,
          },
          description: `${title}, une action pour le climat.`,
          metadata: {
            title: undefined,
            description: `${title} : pourquoi et comment s'y mettre.`,
            jsonLd: undefined,
          },
          media: undefined,
        })
        return [key, { action, rule }] as const
      }
    )
  )

  return Object.fromEntries(entries) as SeededActionsCatalogue
}
