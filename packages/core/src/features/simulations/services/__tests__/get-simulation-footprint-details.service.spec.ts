import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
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
        {
          source: expect.objectContaining({
            ruleName: 'transport . voiture',
            title: 'Voiture',
          }),
          value: 1200,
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
      {
        source: expect.objectContaining({
          ruleName: 'page de fin . consommation . autres achats et loisirs',
          title: 'Shopping and leisure',
          note: 'Excluding clothes and digital devices',
          locale: 'en',
        }),
        value: 1000,
      },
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
        solutions: { title: 'Des solutions pour vous' },
      },
      societalServices: {
        impact: {
          title: "L'impact des services sociétaux sur le climat",
          text: "La collectivité repose sur un certain nombre de **services publics** (santé, éducation, défense, etc.) qui utilisent des bâtiments, des véhicules et de l'énergie, sources d'émissions de gaz à effet de serre.\n\nLe chiffre de 1,4 tonne correspond à ces émissions **divisées par le nombre de Français** !",
        },
        solutions: { title: 'Comment agir' },
      },
    },
    {
      locale: 'en' as const,
      car: {
        impact: {
          title: 'The climate impact of cars',
          text: "Car emissions come from two sources:\n\n- ⛽ The **energy** used for every kilometre, which depends on the vehicle's weight and engine type\n- 🏭 **Building the vehicle**, spread over its lifetime\n\nThe construction footprint of a small electric car is **quickly offset through use**, compared with a petrol or diesel car.",
        },
        solutions: { title: 'Solutions for you' },
      },
      societalServices: {
        impact: {
          title: 'The climate impact of societal services',
          text: 'Society relies on a number of **public services** (health, education, defence, etc.) that use buildings, vehicles and energy, which emit greenhouse gases.\n\nThe figure of 1.4 tonnes is these emissions **divided by the number of French people**!',
        },
        solutions: { title: 'How to act' },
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
        {
          source: expect.objectContaining(societalServices),
          value: 1400,
        },
        { source: expect.objectContaining(car), value: 1000 },
      ])
    }
  )
})
