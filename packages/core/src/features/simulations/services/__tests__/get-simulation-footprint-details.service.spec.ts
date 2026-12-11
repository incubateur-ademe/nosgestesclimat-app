import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { success } from '../../../../lib/result.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { actionAssessmentFactory } from '../../../actions/factories/action-assessment.factory.ts'
import { actionFactory } from '../../../actions/factories/action.factory.ts'
import type { ImpactCo2Slug } from '../../../impact-co2/data/slugs.ts'
import { ImpactCo2RequestFailedError } from '../../../impact-co2/errors.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import { findFootprintSources } from '../../repository/footprint-sources.repository.ts'
import {
  evaluateSimulationWith,
  footprintModel,
} from '../../test-utils/rule-evaluations.ts'
import type { FootprintSources } from '../../types/footprint-source.ts'
import {
  createGetSimulationFootprintDetails,
  type FetchManyEcv,
} from '../get-simulation-footprint-details.service.ts'

const logger = createTestLogger()
const fetchManyEcv = vi.fn<FetchManyEcv>()
const getSimulationFootprintDetails = createGetSimulationFootprintDetails({
  logger,
  fetchManyEcv,
})

/** Impact CO₂ answering `values`, and 1 kg CO₂e for any other slug */
const impactCo2Answers = (values: Partial<Record<ImpactCo2Slug, number>>) => {
  fetchManyEcv.mockImplementation((slugs) =>
    Promise.resolve(
      success(
        Object.fromEntries(
          slugs.map((slug) => [slug, values[slug] ?? 1])
        ) as Partial<Record<ImpactCo2Slug, number>>
      )
    )
  )
}

const createUserSimulation = async () => {
  const user = await userFactory.create()
  const simulation = await simulationFactory
    .completed()
    .params({ userId: user.id })
    .create()
  return { user, simulation }
}

const valuesByRuleName = (footprintSources: FootprintSources | null) =>
  footprintSources?.sources.map(({ source, value }) => [source.ruleName, value])

describe('getSimulationFootprintDetails', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    impactCo2Answers({})
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns null when the simulation has no evaluations', async () => {
    const { user, simulation } = await createUserSimulation()

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    expect(footprintSources).toBeNull()
    // No evaluations means the computation did not run: nothing to report.
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('returns the bilan as total and each source valued by its carbon evaluation', async () => {
    const { user, simulation } = await createUserSimulation()
    await evaluateSimulationWith(
      simulation,
      footprintModel({
        carbone: { bilan: 5000, 'transport . voiture': 1200 },
        eau: { bilan: 300, 'transport . voiture': 999 },
      })
    )

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    const none =
      "Nous n'avons pas encore de contenus spécifiques à vous proposer."
    expect(footprintSources).toEqual({
      total: 5000,
      sources: [
        {
          source: {
            id: '9b28c822-dd23-484f-a66d-0101fc5cf361',
            ruleName: 'transport . voiture',
            title: 'Voiture',
            locale: 'fr',
            display: 'always',
            average: 1292,
            impact: {
              title: "L'impact de la voiture sur le climat",
              text: expect.any(String),
            },
            solutions: {
              title: 'Des solutions pour vous',
              intro: {
                targeted: expect.any(String),
                everyone: expect.any(String),
                none,
              },
            },
          },
          value: 1200,
          actions: [],
          introText: none,
          equivalence: {
            reference: {
              impactCo2Slug: 'voiturethermique',
              quantity: 1000,
              unit: { one: 'km', other: 'km' },
              subLabel: 'en voiture thermique, seul',
              footprintInKg: 1000,
            },
            equivalents: [
              {
                impactCo2Slug: 'voitureelectrique',
                quantity: 1000,
                unit: { one: 'km', other: 'km' },
                subLabel: 'en voiture électrique, seul',
              },
              {
                impactCo2Slug: 'tgv-paris-marseille',
                quantity: 1000,
                unit: { one: 'aller-retour', other: 'allers-retours' },
                subLabel: 'Paris–Marseille en TGV',
              },
            ],
          },
        },
      ],
    })
  })

  it('returns null when no footprint source rule has an evaluation', async () => {
    const { user, simulation } = await createUserSimulation()
    await evaluateSimulationWith(
      simulation,
      footprintModel({ carbone: { bilan: 5000, transport: 1200 } })
    )

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    expect(footprintSources).toBeNull()
  })

  it('returns null without a bilan evaluation', async () => {
    const { user, simulation } = await createUserSimulation()
    await evaluateSimulationWith(
      simulation,
      footprintModel({ carbone: { 'transport . voiture': 1200 } })
    )

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    expect(footprintSources).toBeNull()
  })

  it("returns null for another user's simulation", async () => {
    const [{ simulation }, otherUser] = await Promise.all([
      createUserSimulation(),
      userFactory.create(),
    ])
    await evaluateSimulationWith(
      simulation,
      footprintModel({ carbone: { bilan: 5000, 'transport . voiture': 1200 } })
    )

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: otherUser.id,
      locale: 'fr',
    })

    expect(footprintSources).toBeNull()
  })

  it('keeps the always sources at 0 and drops the positive ones', async () => {
    const { user, simulation } = await createUserSimulation()
    await evaluateSimulationWith(
      simulation,
      footprintModel({
        carbone: {
          bilan: 300,
          'transport . voiture': 0,
          'transport . avion': 0,
          'transport . deux roues': 0,
          'divers . textile': 300,
        },
      })
    )

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    expect(valuesByRuleName(footprintSources)).toEqual([
      ['divers . textile', 300],
      ['transport . voiture', 0],
      ['transport . avion', 0],
    ])
  })

  it('leaves out a source whose rule has no evaluation, even an always one', async () => {
    const { user, simulation } = await createUserSimulation()
    // An older model, without the plane and societal services rules
    await evaluateSimulationWith(
      simulation,
      footprintModel({ carbone: { bilan: 1000, 'transport . voiture': 1000 } })
    )

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    expect(valuesByRuleName(footprintSources)).toEqual([
      ['transport . voiture', 1000],
    ])
  })

  it('logs an error for each source missing its rule evaluation when evaluations exist', async () => {
    const { user, simulation } = await createUserSimulation()
    // An older model, without the plane and societal services rules
    await evaluateSimulationWith(
      simulation,
      footprintModel({ carbone: { bilan: 1000, 'transport . voiture': 1000 } })
    )

    await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    const catalogue = await findFootprintSources('fr')
    const evaluatedRuleNames = ['bilan', 'transport . voiture']
    const expectedMissing = catalogue
      .map(({ ruleName }) => ruleName)
      .filter((ruleName) => !evaluatedRuleNames.includes(ruleName))

    expect(logger.error).toHaveBeenCalledTimes(expectedMissing.length)
    expectedMissing.forEach((ruleName, index) => {
      expect(logger.error).toHaveBeenNthCalledWith(
        index + 1,
        expect.any(Error),
        {
          ruleName,
        }
      )
    })
  })

  it('counts a not applicable or not defined source as 0', async () => {
    const { user, simulation } = await createUserSimulation()
    await evaluateSimulationWith(simulation, {
      bilan: { public: 'oui', valeur: 1000 },
      'services sociétaux': { public: 'oui', valeur: 1000 },
      'transport . voiture': {
        public: 'oui',
        'applicable si': 'non',
        valeur: 500,
      },
      'transport . avion': {
        public: 'oui',
        question: 'Combien ?',
        unité: 'kgCO2e',
      },
    })

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    expect(valuesByRuleName(footprintSources)).toEqual([
      ['services sociétaux', 1000],
      ['transport . voiture', 0],
      ['transport . avion', 0],
    ])
  })

  it('sorts the sources largest first', async () => {
    const { user, simulation } = await createUserSimulation()
    await evaluateSimulationWith(
      simulation,
      footprintModel({
        carbone: {
          bilan: 2800,
          'transport . voiture': 100,
          'logement . chauffage': 400,
          'services sociétaux': 1400,
          'divers . textile': 900,
        },
      })
    )

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    expect(valuesByRuleName(footprintSources)).toEqual([
      ['services sociétaux', 1400],
      ['divers . textile', 900],
      ['logement . chauffage', 400],
      ['transport . voiture', 100],
    ])
  })

  it('resolves the source titles and notes in the requested locale', async () => {
    const { user, simulation } = await createUserSimulation()
    await evaluateSimulationWith(
      simulation,
      footprintModel({
        carbone: {
          bilan: 1000,
          'page de fin . consommation . autres achats et loisirs': 1000,
        },
      })
    )

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'en',
    })

    expect(footprintSources?.sources).toEqual([
      expect.objectContaining({
        source: expect.objectContaining({
          ruleName: 'page de fin . consommation . autres achats et loisirs',
          title: 'Shopping and leisure',
          note: 'Excluding clothes and digital devices',
          locale: 'en',
        }),
        value: 1000,
      }),
    ])
  })

  it.each([
    {
      locale: 'fr' as const,
      car: {
        impact: {
          title: "L'impact de la voiture sur le climat",
          text: "Les émissions de la voiture viennent de deux sources :\n\n- ⛽ L'**énergie** utilisée à chaque kilomètre, qui dépend du poids du véhicule et du type de moteur\n- 🏭 La **construction du véhicule**, amortie sur sa durée de vie\n\nL'empreinte de construction d'une petite voiture électrique est **très vite compensée à l'usage**, comparé à une voiture thermique.",
        },
        solutions: expect.objectContaining({
          title: 'Des solutions pour vous',
        }),
      },
      societalServices: {
        impact: {
          title: "L'impact des services sociétaux sur le climat",
          text: "La collectivité repose sur un certain nombre de **services publics** (santé, éducation, défense, etc.) qui utilisent des bâtiments, des véhicules et de l'énergie, sources d'émissions de gaz à effet de serre.\n\nLe chiffre de 1,4 tonne correspond à ces émissions **divisées par le nombre de Français** !",
        },
        solutions: expect.objectContaining({ title: 'Comment agir' }),
      },
    },
    {
      locale: 'en' as const,
      car: {
        impact: {
          title: 'The climate impact of cars',
          text: "Car emissions come from two sources:\n\n- ⛽ The **energy** used for every kilometre, which depends on the vehicle's weight and engine type\n- 🏭 **Building the vehicle**, spread over its lifetime\n\nThe construction footprint of a small electric car is **quickly offset through use**, compared with a petrol or diesel car.",
        },
        solutions: expect.objectContaining({ title: 'Solutions for you' }),
      },
      societalServices: {
        impact: {
          title: 'The climate impact of societal services',
          text: 'Society relies on a number of **public services** (health, education, defence, etc.) that use buildings, vehicles and energy, which emit greenhouse gases.\n\nThe figure of 1.4 tonnes is these emissions **divided by the number of French people**!',
        },
        solutions: expect.objectContaining({ title: 'How to act' }),
      },
    },
  ])(
    'resolves the sources impact title and text, and solutions title, in $locale',
    async ({ locale, car, societalServices }) => {
      const { user, simulation } = await createUserSimulation()
      await evaluateSimulationWith(
        simulation,
        footprintModel({
          carbone: {
            bilan: 3000,
            'services sociétaux': 1400,
            'transport . voiture': 1000,
          },
        })
      )

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale,
      })

      expect(footprintSources?.sources).toEqual([
        expect.objectContaining({
          source: expect.objectContaining(societalServices),
          value: 1400,
        }),
        expect.objectContaining({
          source: expect.objectContaining(car),
          value: 1000,
        }),
      ])
    }
  )

  describe('solutions', () => {
    // Rule ids linked to the car in the catalogue
    const ECO_DRIVING = '14f89d9a-36b4-4047-8b92-0f829a544512' // targeted
    const DAILY_CARPOOLING = '4ff71cbb-c342-4e2f-a153-400598678858' // targeted
    const MOTORWAY_SPEED = '598fbb1e-0137-42c0-8e19-903df10f39db' // targeted
    const HOLIDAY_CARPOOLING = '102027d7-0229-48cb-9f2a-3d836d6665ff' // targeted
    const SHORT_TRIPS = '9ec9c596-7675-470d-a306-1e63d5293aed' // targeted
    // Linked to the car and the plane, applies to everyone: not targeted
    const LOW_CARBON_HOLIDAYS = '7b39a171-9db7-4f16-bfdd-9ee12c53006e'
    const NOT_TARGETED_RULE_IDS = new Set([LOW_CARBON_HOLIDAYS])

    const evaluateCarAndPlane = async () => {
      const { user, simulation } = await createUserSimulation()
      await evaluateSimulationWith(
        simulation,
        footprintModel({
          carbone: {
            bilan: 3000,
            'transport . voiture': 2000,
            'transport . avion': 1000,
          },
        })
      )
      return { user, simulation }
    }

    const createAssessedAction = async (
      simulationId: string,
      ruleId: string,
      assessment: (
        factory: typeof actionAssessmentFactory
      ) => typeof actionAssessmentFactory
    ) => {
      const action = await actionFactory
        .published()
        .params({ ruleId, targeted: !NOT_TARGETED_RULE_IDS.has(ruleId) })
        .create()
      await assessment(actionAssessmentFactory)
        .params({ simulationId, actionId: action.id })
        .create()
      return action
    }

    const sourceByRuleName = (
      footprintSources: FootprintSources | null,
      ruleName: string
    ) =>
      footprintSources?.sources.find(
        ({ source }) => source.ruleName === ruleName
      )

    const actionRuleIds = (
      footprintSources: FootprintSources | null,
      ruleName: string
    ) =>
      sourceByRuleName(footprintSources, ruleName)?.actions.map(
        ({ ruleId }) => ruleId
      )

    it('returns the applicable linked actions, the most impactful first and those without a numeric impact last', async () => {
      const { user, simulation } = await evaluateCarAndPlane()
      await createAssessedAction(simulation.id, ECO_DRIVING, (factory) =>
        factory.applicable({ impact: 100 })
      )
      await createAssessedAction(simulation.id, MOTORWAY_SPEED, (factory) =>
        factory.applicable({ impact: undefined })
      )
      await createAssessedAction(simulation.id, DAILY_CARPOOLING, (factory) =>
        factory.applicable({ impact: 500 })
      )
      await createAssessedAction(simulation.id, HOLIDAY_CARPOOLING, (factory) =>
        factory.inapplicable()
      )
      await createAssessedAction(simulation.id, SHORT_TRIPS, (factory) =>
        factory.unknownApplicability()
      )
      // Applicable, but linked to no footprint source
      await createAssessedAction(
        simulation.id,
        '00000000-0000-4000-8000-000000000000',
        (factory) => factory.applicable({ impact: 1000 })
      )

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'fr',
      })

      expect(actionRuleIds(footprintSources, 'transport . voiture')).toEqual([
        DAILY_CARPOOLING,
        ECO_DRIVING,
        MOTORWAY_SPEED,
      ])
      expect(actionRuleIds(footprintSources, 'transport . avion')).toEqual([])
    })

    it('shows an action linked to several sources in each of them', async () => {
      const { user, simulation } = await evaluateCarAndPlane()
      await createAssessedAction(
        simulation.id,
        LOW_CARBON_HOLIDAYS,
        (factory) => factory.applicable({ impact: 200 })
      )

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'fr',
      })

      expect(actionRuleIds(footprintSources, 'transport . voiture')).toEqual([
        LOW_CARBON_HOLIDAYS,
      ])
      expect(actionRuleIds(footprintSources, 'transport . avion')).toEqual([
        LOW_CARBON_HOLIDAYS,
      ])
    })

    it.each([
      {
        situation: 'a targeted action is shown',
        ruleIds: [ECO_DRIVING, LOW_CARBON_HOLIDAYS],
        introText:
          "Se passer de la voiture dès que possible, c'est bon pour **le climat, la santé et le porte-monnaie** !",
      },
      {
        situation: 'only actions for everyone are shown',
        ruleIds: [LOW_CARBON_HOLIDAYS],
        introText:
          'Vous semblez avoir un usage modéré de la voiture, bravo ! Et si vous proposiez à vos proches, vos voisins et vos collègues de passer également à une mobilité moins carbonée ?',
      },
      {
        situation: 'no action is shown',
        ruleIds: [],
        introText:
          "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
      },
    ])(
      'chooses the intro text when $situation',
      async ({ ruleIds, introText }) => {
        const { user, simulation } = await evaluateCarAndPlane()
        for (const ruleId of ruleIds) {
          await createAssessedAction(simulation.id, ruleId, (factory) =>
            factory.applicable()
          )
        }
        // A targeted action that does not apply does not count
        await createAssessedAction(simulation.id, SHORT_TRIPS, (factory) =>
          factory.inapplicable()
        )

        const footprintSources = await getSimulationFootprintDetails({
          simulationId: simulation.id,
          userId: user.id,
          locale: 'fr',
        })

        expect(
          sourceByRuleName(footprintSources, 'transport . voiture')?.introText
        ).toBe(introText)
      }
    )

    it('counts an action not known to be targeted as one for everyone', async () => {
      const { user, simulation } = await evaluateCarAndPlane()
      const action = await actionFactory
        .published()
        .params({ ruleId: ECO_DRIVING, targeted: undefined })
        .create()
      await actionAssessmentFactory
        .applicable()
        .params({ simulationId: simulation.id, actionId: action.id })
        .create()

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'fr',
      })

      expect(
        sourceByRuleName(footprintSources, 'transport . voiture')?.introText
      ).toBe(
        'Vous semblez avoir un usage modéré de la voiture, bravo ! Et si vous proposiez à vos proches, vos voisins et vos collègues de passer également à une mobilité moins carbonée ?'
      )
    })

    it('chooses the intro text in the requested locale', async () => {
      const { user, simulation } = await evaluateCarAndPlane()

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'en',
      })

      expect(
        sourceByRuleName(footprintSources, 'transport . voiture')?.introText
      ).toBe("We don't have specific content to suggest to you yet.")
    })
  })

  describe('equivalence', () => {
    it('computes the reference footprint and the equivalent quantities from Impact CO₂ values', async () => {
      const { user, simulation } = await createUserSimulation()
      await evaluateSimulationWith(
        simulation,
        footprintModel({
          carbone: { bilan: 1000, 'transport . voiture': 1000 },
        })
      )
      impactCo2Answers({
        voiturethermique: 0.2,
        voitureelectrique: 0.1,
        'tgv-paris-marseille': 4,
      })

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'fr',
      })

      expect(footprintSources?.sources[0].equivalence).toEqual({
        reference: {
          impactCo2Slug: 'voiturethermique',
          quantity: 1000,
          unit: { one: 'km', other: 'km' },
          subLabel: 'en voiture thermique, seul',
          footprintInKg: 200,
        },
        equivalents: [
          {
            impactCo2Slug: 'voitureelectrique',
            quantity: 2000,
            unit: { one: 'km', other: 'km' },
            subLabel: 'en voiture électrique, seul',
          },
          {
            impactCo2Slug: 'tgv-paris-marseille',
            quantity: 50,
            unit: { one: 'aller-retour', other: 'allers-retours' },
            subLabel: 'Paris–Marseille en TGV',
          },
        ],
      })
    })
    it('values the reference quantity and shows its quantity display, when the unit has its own scale', async () => {
      const { user, simulation } = await createUserSimulation()
      await evaluateSimulationWith(
        simulation,
        footprintModel({
          carbone: {
            bilan: 1000,
            'page de fin . alimentation . boisson': 1000,
          },
        })
      )
      impactCo2Answers({
        cafe: 0.5,
        repasavecduboeuf: 5,
        voiturethermique: 0.2,
      })

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'fr',
      })

      expect(footprintSources?.sources[0].equivalence?.reference).toEqual({
        impactCo2Slug: 'cafe',
        quantity: 365,
        quantityDisplay: 1,
        unit: { one: 'café par jour', other: 'cafés par jour' },
        subLabel: 'pendant un an',
        footprintInKg: 182.5,
      })
    })

    it('resolves the equivalence units and sub-labels in the requested locale', async () => {
      const { user, simulation } = await createUserSimulation()
      await evaluateSimulationWith(
        simulation,
        footprintModel({ carbone: { bilan: 1000, 'transport . avion': 1000 } })
      )

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'en',
      })

      expect(footprintSources?.sources[0].equivalence).toEqual({
        reference: expect.objectContaining({
          unit: { one: 'return trip', other: 'return trips' },
          subLabel: 'Paris–New York by plane',
        }),
        equivalents: [
          expect.objectContaining({
            unit: { one: 'km', other: 'km' },
            subLabel: 'in a petrol or diesel car, alone',
          }),
          expect.objectContaining({
            unit: { one: 'return trip', other: 'return trips' },
            subLabel: 'Paris–Berlin by high-speed train',
          }),
        ],
      })
    })

    it('reads the values of every slug the catalogue uses at once', async () => {
      const { user, simulation } = await createUserSimulation()
      await evaluateSimulationWith(
        simulation,
        footprintModel({
          carbone: {
            bilan: 2000,
            'transport . voiture': 1000,
            'transport . avion': 1000,
          },
        })
      )

      await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'fr',
      })

      expect(fetchManyEcv).toHaveBeenCalledOnce()
      const [slugs] = fetchManyEcv.mock.calls[0]
      // From the car, the plane and the food sources, whichever are shown
      expect(slugs).toEqual(
        expect.arrayContaining([
          'voiturethermique',
          'avion-pny',
          'tgv-paris-berlin',
          'repasavecduboeuf',
        ])
      )
      expect(new Set(slugs).size).toBe(slugs.length)
    })

    it('has no equivalence for a source without one, such as public services', async () => {
      const { user, simulation } = await createUserSimulation()
      await evaluateSimulationWith(
        simulation,
        footprintModel({ carbone: { bilan: 1400, 'services sociétaux': 1400 } })
      )

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'fr',
      })

      expect(footprintSources?.sources[0].equivalence).toBeNull()
      expect(logger.error).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ impactCo2Slug: expect.anything() })
      )
    })

    it('has no equivalence, and logs the error, when Impact CO₂ fails', async () => {
      const { user, simulation } = await createUserSimulation()
      await evaluateSimulationWith(
        simulation,
        footprintModel({
          carbone: {
            bilan: 2000,
            'transport . voiture': 1000,
            'transport . avion': 1000,
          },
        })
      )
      const error = new ImpactCo2RequestFailedError({
        message: 'Impact CO₂ request failed with status 503',
        status: 503,
      })
      fetchManyEcv.mockResolvedValue({ success: false, error })

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'fr',
      })

      expect(footprintSources?.sources).toEqual([
        expect.objectContaining({ value: 1000, equivalence: null }),
        expect.objectContaining({ value: 1000, equivalence: null }),
      ])
      // Once, not once per source
      expect(
        vi.mocked(logger.error).mock.calls.filter(([err]) => err === error)
      ).toHaveLength(1)
    })

    it('has no equivalence, and logs an error, when Impact CO₂ lacks one of its slugs', async () => {
      const { user, simulation } = await createUserSimulation()
      await evaluateSimulationWith(
        simulation,
        footprintModel({
          carbone: {
            bilan: 2000,
            'transport . voiture': 1200,
            'transport . avion': 800,
          },
        })
      )
      fetchManyEcv.mockImplementation((slugs) =>
        Promise.resolve(
          success(
            Object.fromEntries(
              slugs
                .filter((slug) => slug !== 'tgv-paris-marseille')
                .map((slug) => [slug, 1])
            ) as Partial<Record<ImpactCo2Slug, number>>
          )
        )
      )

      const footprintSources = await getSimulationFootprintDetails({
        simulationId: simulation.id,
        userId: user.id,
        locale: 'fr',
      })

      expect(footprintSources?.sources).toEqual([
        expect.objectContaining({
          source: expect.objectContaining({ title: 'Voiture' }),
          equivalence: null,
        }),
        expect.objectContaining({
          source: expect.objectContaining({ title: 'Avion' }),
          equivalence: expect.anything(),
        }),
      ])
      expect(logger.error).toHaveBeenCalledWith(expect.any(Error), {
        footprintSourceId: footprintSources?.sources[0].source.id,
        impactCo2Slug: 'tgv-paris-marseille',
      })
    })
  })
})
