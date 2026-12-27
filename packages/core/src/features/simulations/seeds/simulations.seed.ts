import pkg from '@incubateur-ademe/nosgestesclimat/package.json' with { type: 'json' }
import type Engine from 'publicodes'
import { noopLogger } from '../../logger/index.ts'
import { createResolvePublicRules } from '../../models/services/resolve-public-rules.service.ts'
import type { Model } from '../../models/types/model.ts'
import { simulationFactory } from '../factories/simulation.factory.ts'
import { createEvaluateSimulation } from '../services/evaluate-simulation.service.ts'
import {
  getModelEngine,
  getPersona,
  getPersonaComputation,
  pickPersonaName,
  type PersonaName,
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
 * The personas are drawn up front and seeded group by group through a single
 * shared engine: its situation is set once per group, so the group's
 * simulations benefit from the publicodes evaluation cache, and the cache is
 * reset between groups, so the memory a full evaluation retains stays bounded
 * to one persona at a time. Each simulation still stores its rule evaluations,
 * action rules included, through the path the computation job uses.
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

  const groupSizes = new Map<PersonaName, number>()
  for (const name of Array.from({ length: count }, () => pickPersonaName())) {
    groupSizes.set(name, (groupSizes.get(name) ?? 0) + 1)
  }

  const engine = getModelEngine()

  for (const [personaName, groupSize] of groupSizes) {
    try {
      // `setSituation` resets the evaluation cache: the group starts cold and
      // warms up as its simulations are evaluated.
      engine.setSituation(getPersona(personaName).situation)
      const computation = getPersonaComputation(personaName, engine)

      for (let index = 0; index < groupSize; index++) {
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
    } finally {
      // Drop the evaluation cache the group built before the engine moves to
      // another situation or goes idle, as the computation worker does after
      // each job: a retained cache is a full model evaluation, kept alive
      // otherwise.
      engine.resetCache()
    }
  }

  return simulationIds
}
