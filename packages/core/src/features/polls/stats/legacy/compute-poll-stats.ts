/**
 * Ported from the legacy server (apps/server/src/features/simulations/simulations.service.ts).
 * Does not meet core quality standards and will be replaced by an
 * engine-based evaluation in Phase 2.
 */
import type {
  DottedName,
  FunFacts,
  NGCRules,
} from '@incubateur-ademe/nosgestesclimat'
import modelRules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import modelFunFacts from '@incubateur-ademe/nosgestesclimat/public/funFactsRules.json' with { type: 'json' }
import * as v from 'valibot'
import { toError } from '../../../../lib/to-error.ts'
import { prisma } from '../../../../prisma/client.ts'
import type { SimulationStatus } from '../../../../prisma/generated/client.ts'
import type { Logger } from '../../../logger/index.ts'
import { isSimulationCompleted } from '../../../simulations/helpers/simulation-guards.ts'
import {
  COMPLETED_SIMULATION_STATUSES,
  isSimulationCompleted,
} from '../../../simulations/helpers/simulation-guards.ts'
import {
  ComputedResultsSchema,
  type ComputedResults,
} from '../../../simulations/validators/computed-results.schema.ts'
import type { SimulationStatus } from '../../../simulations/validators/simulation.schema.ts'
import {
  SituationSchema,
  type Situation,
} from '../../../simulations/validators/situation.schema.ts'
import { getSituationDottedNameValue } from './evaluate-situation.ts'
import { sumNested } from './sum-nested.ts'

const MAX_VALUE = 100000
const BATCH_SIZE = 100

const frRules = modelRules as Partial<NGCRules>
const funFactsRules = modelFunFacts as { [k in keyof FunFacts]: DottedName }

const getEmptyComputedResults = (): ComputedResults => ({
  carbone: {
    bilan: 0,
    categories: {
      'services sociétaux': 0,
      alimentation: 0,
      divers: 0,
      logement: 0,
      transport: 0,
    },
    subcategories: {},
  },
  eau: {
    bilan: 0,
    categories: {
      'services sociétaux': 0,
      alimentation: 0,
      divers: 0,
      logement: 0,
      transport: 0,
    },
    subcategories: {},
  },
})

type SimulationToCompute = {
  status: SimulationStatus
  computedResults: ComputedResults
  situation: Situation
}

const isValidSimulation = (simulation: {
  status: SimulationStatus
  computedResults: unknown
  situation: unknown
}): simulation is SimulationToCompute => {
  if (!isSimulationCompleted(simulation)) {
    return false
  }

  const computedResults = v.safeParse(
    ComputedResultsSchema,
    simulation.computedResults
  )

  const situation = v.safeParse(SituationSchema, simulation.situation)

  if (computedResults.issues || situation.issues) {
    return false
  }

  return [
    computedResults.output.carbone.bilan,
    ...Object.values(computedResults.output.carbone.categories),
  ].every((value) => value <= MAX_VALUE)
}

async function* batchPollSimulations(pollId: string) {
  let cursor: { id: string } | undefined

  while (true) {
    const rows = await prisma.simulationPoll.findMany({
      take: BATCH_SIZE,
      skip: cursor ? 1 : 0,
      ...(cursor ? { cursor } : {}),
      where: {
        pollId,
        simulation: {
          status: { in: [...COMPLETED_SIMULATION_STATUSES] },
        },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        simulationId: true,
        simulation: {
          select: {
            status: true,
            computedResults: true,
            situation: true,
          },
        },
      },
    })

    if (rows.length === 0) {
      break
    }

    for (const row of rows) {
      yield row
    }

    cursor = { id: rows[rows.length - 1].id }
  }
}

export function createComputePollStats({ logger }: { logger: Logger }) {
  return logger.withSpan(
    'core.service.computePollStats',
    ['pollId'],
    async ({
      pollId,
      logger,
    }: {
      pollId: string
      logger: Logger
    }): Promise<{
      computedResults: ComputedResults
      funFacts: FunFacts
      participantsCount: number
    }> => {
      let simulationCount = 0
      let participantsCount = 0
      let computedResults = getEmptyComputedResults()
      const funFactValues: { [key in DottedName]?: number } = {}

      for await (const { simulation, simulationId } of batchPollSimulations(
        pollId
      )) {
        // Counted even when the results cannot be aggregated: the simulation
        // took part.
        participantsCount++

        if (!isValidSimulation(simulation)) {
          // Skipped silently, the poll totals lose it: naming it is the only
          // way to tell a data problem from a quiet poll.
          logger.warn('Skipping a simulation the poll stats cannot read', {
            simulationId,
          })
          continue
        }

        simulationCount++
        computedResults = sumNested(
          computedResults,
          simulation.computedResults
        ) as ComputedResults

        for (const dottedName of Object.values(funFactsRules)) {
          if (dottedName in frRules) {
            let value = 0
            try {
              value = getSituationDottedNameValue({
                dottedName,
                situation: simulation.situation,
                rules: frRules,
              })
            } catch (error) {
              logger.error(toError(error), { dottedName: dottedName })
            }
            funFactValues[dottedName] = (funFactValues[dottedName] || 0) + value
          }
        }
      }

      // The duration scales with the rows the batch iterated, not with the
      // ones it could aggregate: both are recorded, and they differ on the
      // invalid simulations.
      logger.setSpanAttribute('participantsCount', participantsCount)
      logger.setSpanAttribute('simulationCount', simulationCount)

      const funFacts = Object.fromEntries(
        Object.entries(funFactsRules).map(([key, dottedName]) => {
          let value = funFactValues[dottedName] || 0

          if (key.startsWith('average')) {
            value = value / simulationCount
          }

          if (key.startsWith('percentage')) {
            value = (value / simulationCount) * 100
          }

          return [key, value]
        })
      ) as FunFacts

      return { computedResults, funFacts, participantsCount }
    }
  )
}
