import { faker } from '@faker-js/faker'
import { Factory } from 'fishery'
import { ruleFactory } from '../../models/factories/rule.factory.ts'
import type {
  RuleEvaluation,
  RuleValue,
} from '../../models/types/rule-evaluation.ts'
import type { Rule } from '../../models/types/rule.ts'
import { createRuleEvaluations } from '../repository/rule-evaluations.repository.ts'

interface RuleEvaluationTransientParams {
  /** The stored rule evaluated: `create` stores a rule of its own without it. */
  rule?: Rule
}

class RuleEvaluationFactory extends Factory<
  RuleEvaluation,
  RuleEvaluationTransientParams
> {
  /** The evaluation of a stored rule, for the rule's metric. */
  rule(rule: Rule) {
    return this.params({
      name: rule.name,
      metric: rule.appliesToWaterMetric ? 'water' : null,
    }).transient({ rule })
  }

  applicable(value: RuleValue) {
    return this.params({ applicable: true, value })
  }

  notApplicable() {
    return this.params({ applicable: false })
  }

  notDefined() {
    return this.params({ applicable: undefined })
  }
}

/**
 * A stored rule evaluation, without missing variables. `create` stores it
 * against the rule given through `rule()`, or against a new rule row named
 * after the evaluation.
 */
export const ruleEvaluationFactory = RuleEvaluationFactory.define(
  ({ sequence, params, transientParams, onCreate }) => {
    onCreate(async (evaluation) => {
      const rule =
        transientParams.rule ??
        (await ruleFactory.create({
          name: evaluation.name,
          appliesToWaterMetric: evaluation.metric === 'water',
        }))
      await createRuleEvaluations(
        [{ ...evaluation, missingVariables: [] }],
        [rule]
      )
      return evaluation
    })

    const base = {
      name: `footprint . ${faker.lorem.word()} ${sequence}`,
      metric: null,
      simulationId: faker.string.uuid(),
      createdAt: faker.date.recent(),
    }

    // A trait's applicability must not inherit the default value.
    return 'applicable' in params
      ? { ...base, applicable: undefined }
      : {
          ...base,
          applicable: true,
          value: faker.number.float({ min: 0, max: 5000, multipleOf: 0.01 }),
        }
  }
)
