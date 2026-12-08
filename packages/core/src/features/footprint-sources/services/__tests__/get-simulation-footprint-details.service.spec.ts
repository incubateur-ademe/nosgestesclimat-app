import { afterEach, describe, expect, it } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import {
  evaluateSimulationWith,
  footprintModel,
} from '../../../simulations/test-utils/rule-evaluations.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import type { FootprintSources } from '../../types/footprint-source.ts'
import { getSimulationFootprintDetails } from '../get-simulation-footprint-details.service.ts'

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

  it('resolves the source titles in the requested locale', async () => {
    const { user, simulation } = await createUserSimulation()
    await evaluateSimulationWith(
      simulation,
      footprintModel({ carbone: { bilan: 1000, 'transport . voiture': 1000 } })
    )

    const footprintSources = await getSimulationFootprintDetails({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'en',
    })

    expect(footprintSources?.sources).toEqual([
      {
        source: expect.objectContaining({
          ruleName: 'transport . voiture',
          title: 'Car',
          locale: 'en',
        }),
        value: 1000,
      },
    ])
  })
})
