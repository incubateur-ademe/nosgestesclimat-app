import type { Transaction } from '../../../lib/transaction.ts'
import { prisma } from '../../../prisma/client.ts'
import {
  missingVariableRuleIdOf,
  ruleIdByKey,
  ruleIdOrThrow,
} from '../../models/helpers/rule-key.ts'
import type {
  NewRuleEvaluation,
  RuleEvaluation,
} from '../../models/types/rule-evaluation.ts'
import type { Rule } from '../../models/types/rule.ts'
import {
  mapNewRuleEvaluationMissingVariablesToPrisma,
  mapNewRuleEvaluationToPrisma,
  mapRuleEvaluation,
} from './rule-evaluation.mapper.ts'

/** The evaluations of the simulation's public rules, the model's output contract. */
export const findPublicRuleEvaluationsBySimulation = async (
  simulationId: string
): Promise<RuleEvaluation[]> => {
  const rows = await prisma.ruleEvaluation.findMany({
    where: { simulationId, rule: { public: true } },
    include: {
      // Missing variables are links, not evaluations: reading them would join every evaluation.
      rule: { select: { name: true, appliesToWaterMetric: true } },
    },
  })
  return rows.map(mapRuleEvaluation)
}

/**
 * The carbon evaluations of the named rules, read only when the simulation
 * belongs to `userId`.
 */
export const findCarbonRuleEvaluationsByUserSimulation = async ({
  simulationId,
  userId,
  names,
}: {
  simulationId: string
  userId: string
  names: string[]
}): Promise<RuleEvaluation[]> => {
  const rows = await prisma.ruleEvaluation.findMany({
    where: {
      simulationId,
      simulation: { userId },
      rule: { name: { in: names }, appliesToWaterMetric: false },
    },
    include: {
      rule: { select: { name: true, appliesToWaterMetric: true } },
    },
  })
  return rows.map(mapRuleEvaluation)
}

export const deleteRuleEvaluationsBySimulation = async (
  simulationId: string,
  { session = prisma }: { session?: Transaction } = {}
): Promise<void> => {
  await session.ruleEvaluation.deleteMany({
    where: { simulationId },
  })
}

/**
 * Each evaluation references its metric's rule row; each link the missing
 * variable's row of the reporting metric when stored, else its default row.
 * `rules` is passed already stored: resolving by name here would add a db
 * roundtrip to every simulation computation.
 */
export const createRuleEvaluations = async (
  evaluations: NewRuleEvaluation[],
  rules: Rule[],
  { session = prisma }: { session?: Transaction } = {}
): Promise<void> => {
  const idByKey = ruleIdByKey(rules)

  await session.ruleEvaluation.createMany({
    data: evaluations.map((evaluation) =>
      mapNewRuleEvaluationToPrisma(
        ruleIdOrThrow(idByKey, evaluation.name, evaluation.metric),
        evaluation
      )
    ),
  })

  const missingVariables = evaluations.flatMap((evaluation) => {
    const ruleId = ruleIdOrThrow(idByKey, evaluation.name, evaluation.metric)
    return evaluation.missingVariables.map((missingVariable) =>
      mapNewRuleEvaluationMissingVariablesToPrisma(
        ruleId,
        missingVariableRuleIdOf(
          idByKey,
          missingVariable.name,
          evaluation.metric
        ),
        evaluation,
        missingVariable
      )
    )
  })
  if (missingVariables.length > 0) {
    await session.ruleEvaluationMissingVariable.createMany({
      data: missingVariables,
    })
  }
}
