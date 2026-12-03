import type { RawPublicodes } from 'publicodes'
import { transaction } from '../../../lib/transaction.ts'
import { createTestLogger } from '../../../test-utils/logger.ts'
import { createResolvePublicRules } from '../../models/services/resolve-public-rules.service.ts'
import {
  createTestEngine,
  METRIC_RULE,
} from '../../simulation-computation/factories/engine.factory.ts'
import { createEvaluateSimulation } from '../services/evaluate-simulation.service.ts'
import type { Simulation } from '../types/simulation.ts'
import type { ComputedResultsMetric } from '../validators/computed-results.schema.ts'

type FootprintValue = number | boolean

/** Each public rule's value, per `computedResults` metric. */
type Footprint = Partial<
  Record<ComputedResultsMetric, Record<string, FootprintValue>>
>

const toPublicodes = (value: FootprintValue) =>
  typeof value === 'boolean' ? (value ? 'oui' : 'non') : value

/**
 * A test model where each rule of `footprint` is public and worth its value
 * under each metric. A rule with an `eau` value applies to the water metric
 * (`empreinte eau: oui`) and is worth 0 under `carbone` unless given one.
 */
export const footprintModel = ({
  carbone = {},
  eau = {},
}: Footprint): RawPublicodes<string> => {
  const names = new Set([...Object.keys(carbone), ...Object.keys(eau)])

  return Object.fromEntries(
    [...names].map((name) => {
      const carboneValue = toPublicodes(carbone[name] ?? 0)
      if (!(name in eau)) {
        return [name, { public: 'oui', valeur: carboneValue }]
      }
      return [
        name,
        {
          public: 'oui',
          'empreinte eau': 'oui',
          valeur: {
            variations: [
              { si: "métrique = 'eau'", alors: toPublicodes(eau[name]) },
              { sinon: carboneValue },
            ],
          },
        },
      ]
    })
  )
}

/**
 * Stores the simulation's rule evaluations as the computation job does:
 * `model`'s public rules are resolved, then evaluated per metric by
 * `evaluateSimulation`. Throws when the evaluation fails.
 */
export const evaluateSimulationWith = async (
  simulation: Simulation,
  model: RawPublicodes<string>
): Promise<void> => {
  // Its own logger: the spec's spies only see the service under test.
  const evaluateSimulation = createEvaluateSimulation({
    logger: createTestLogger(),
  })
  const engine = createTestEngine({ ...METRIC_RULE, ...model })
  const publicRules = await createResolvePublicRules()(engine, simulation.model)

  const evaluated = await transaction((session) =>
    evaluateSimulation(engine, simulation.id, publicRules, { session })
  )
  if (!evaluated.success) {
    throw evaluated.error
  }
}
