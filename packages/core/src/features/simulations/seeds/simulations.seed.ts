import pkg from '@incubateur-ademe/nosgestesclimat/package.json' with { type: 'json' }
import type Engine from 'publicodes'
import { noopLogger } from '../../logger/index.ts'
import { createResolvePublicRules } from '../../models/services/resolve-public-rules.service.ts'
import type { Model } from '../../models/types/model.ts'
import { simulationFactory } from '../factories/simulation.factory.ts'
import { createEvaluateSimulation } from '../services/evaluate-simulation.service.ts'
import {
  getPersonaComputation,
  getPersonaEngine,
  pickPersonaName,
} from './persona-computations.ts'

/**
 * The model demo simulations are answered against: the installed model, exactly
 * as the app records it when a simulation is completed. The version is reduced
 * to its `major.minor.patch`, which is the shape the database accepts.
 */
const SEED_MODEL: Model = {
  locale: 'fr',
  region: 'FR',
  version: {
    publishedTag: pkg.version.match(/^(\d+\.\d+\.\d+)/)!.pop()!,
  },
}

const resolvePublicRules = createResolvePublicRules()
const evaluateSimulation = createEvaluateSimulation({ logger: noopLogger })

/**
 * Stores the simulation's rule evaluations as the computation job does, action
 * rules included: they are what personalize the simulation's actions.
 */
const seedRuleEvaluations = async (
  simulationId: string,
  engine: Engine
): Promise<void> => {
  const publicRules = await resolvePublicRules(engine, SEED_MODEL)

  const evaluated = await evaluateSimulation(engine, simulationId, publicRules)

  if (!evaluated.success) throw evaluated.error
}

export interface SimulationSeedShape {
  count: number
  /** When set, the simulations belong to this user. Anonymous otherwise. */
  userId?: string
  /** When set, the simulations are attached to this poll as its participants. */
  pollId?: string
}

/**
 * Seeds `count` finished simulations, each answered from a persona drawn at
 * random.
 *
 * The personas' situations, footprints and rule evaluations are computed once
 * and cached, however many simulations are drawn from them. Each simulation
 * still stores its rule evaluations, action rules included, through the path
 * the computation job uses.
 *
 * Returns the ids of the simulations it created.
 */
export const seedSimulations = async ({
  count,
  userId,
  pollId,
}: SimulationSeedShape): Promise<string[]> => {
  const factory = pollId
    ? simulationFactory.withPollId(pollId)
    : simulationFactory

  const simulationIds: string[] = []

  for (let index = 0; index < count; index++) {
    const personaName = pickPersonaName()

    const engine = getPersonaEngine(personaName)
    const computation = getPersonaComputation(personaName, engine)

    const simulation = await factory.create({
      // Anonymous by default: a poll participation is recorded without an
      // account, and only an account-owning batch passes a userId.
      userId: userId ?? null,
      model: SEED_MODEL,
      date: new Date(),
      status: 'full_result_seen',
      situation: computation.situation,
      foldedSteps: [],
      computedResults: computation.computedResults,
    })

    simulationIds.push(simulation.id)

    await seedRuleEvaluations(simulation.id, engine)
  }

  return simulationIds
}
