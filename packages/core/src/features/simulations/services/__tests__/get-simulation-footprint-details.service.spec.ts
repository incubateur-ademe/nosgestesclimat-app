import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { actionAssessmentFactory } from '../../../actions/factories/action-assessment.factory.ts'
import { actionFactory } from '../../../actions/factories/action.factory.ts'
import type { FindImpactCo2Values } from '../../../impact-co2/client.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import { findFootprintSources } from '../../repository/footprint-sources.repository.ts'
import {
  evaluateSimulationWith,
  footprintModel,
} from '../../test-utils/rule-evaluations.ts'
import type { FootprintSources } from '../../types/footprint-source.ts'
import { createGetSimulationFootprintDetails } from '../get-simulation-footprint-details.service.ts'

const logger = createTestLogger()
const getSimulationFootprintDetails = createGetSimulationFootprintDetails({
  logger,
  findImpactCo2Values: vi.fn<FindImpactCo2Values>(),
})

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

    expect(footprintSources).toEqual({
      total: 5000,
      sources: [
        expect.objectContaining({
          source: expect.objectContaining({
            ruleName: 'transport . voiture',
            title: 'Voiture',
          }),
          value: 1200,
        }),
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
    // Linked to the car and the plane, applies to everyone
    const LOW_CARBON_HOLIDAYS = '7b39a171-9db7-4f16-bfdd-9ee12c53006e'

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
      const action = await actionFactory.published().params({ ruleId }).create()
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
})
