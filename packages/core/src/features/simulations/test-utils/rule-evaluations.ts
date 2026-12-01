import type {
  NewRuleEvaluation,
  RuleEvaluationOutput,
} from '../../models/types/rule-evaluation.ts'
import type { Rule } from '../../models/types/rule.ts'
import { createRuleEvaluations } from '../repository/rule-evaluations.repository.ts'
import type { Simulation } from '../types/simulation.ts'

/** Seeds a rule evaluation of the simulation through the write path. */
export const evaluateRule = async (
  simulation: Simulation,
  rule: Rule,
  output: RuleEvaluationOutput
): Promise<void> => {
  const evaluation: NewRuleEvaluation = {
    name: rule.name,
    metric: rule.appliesToWaterMetric ? 'water' : null,
    simulationId: simulation.id,
    createdAt: new Date(),
    ...output,
    missingVariables: [],
  }
  await createRuleEvaluations([evaluation], [rule])
}
