import type Engine from 'publicodes'
import { failure, success } from '../../../lib/result.ts'
import {
  RuleEvaluationThrewError,
  UnexpectedNodeValueError,
} from '../errors.ts'
import type { NewRuleEvaluationResult } from '../types/rule-evaluation.ts'
import type { Metric } from '../types/rule.ts'

/** Evaluates `ruleName` for `metric` in the engine's current situation. */
export const evaluateModelRule = ({
  engine,
  ruleName,
  simulationId,
  createdAt,
  metric = null,
}: {
  engine: Engine
  ruleName: string
  simulationId: string
  createdAt: Date
  /** The metric to evaluate the rule for; none is the default one. */
  metric?: Metric | null
}): NewRuleEvaluationResult => {
  let evaluation: {
    nodeValue: unknown
    type?: 'number' | 'boolean' | 'string' | 'date' | 'reference'
    missingVariables: Record<string, number>
  }

  try {
    // The `{ valeur, contexte }` form triggers a publicodes 1.10.4 bug on
    // rules with nested contexts and self-reference, evaluated cold: the
    // rule's own context is replaced and dependent values collapse. The
    // default (carbon) metric needs no context — the model defaults to
    // `'carbone'` — so it is evaluated as a plain string, which the client
    // also uses and which is never affected.
    evaluation =
      metric === 'water'
        ? engine.evaluate({
            valeur: ruleName,
            contexte: { métrique: "'eau'" },
          })
        : engine.evaluate(ruleName)
  } catch (cause) {
    return failure(new RuleEvaluationThrewError({ ruleName, cause, metric }))
  }

  const { nodeValue, missingVariables, type } = evaluation

  const rule = {
    name: ruleName,
    metric,
    simulationId,
    createdAt,
    // A `par défaut` rule refers to itself: Publicodes lists it among its own
    // missing variables, and the evaluation keeps it. The `métrique` rule is
    // an internal mechanism, not a user question: evaluated without context
    // it is reported as missing, but it always defaults to `'carbone'`.
    missingVariables: Object.entries(missingVariables)
      .filter(([name]) => name !== 'métrique')
      .map(([name, weight]) => ({ name, weight })),
  }

  // A date is not a storable value: its nodeValue is only its text, named by its type.
  if (type === 'date') {
    return failure(
      new UnexpectedNodeValueError({ ruleName, metric, nodeValue: type })
    )
  }

  if (typeof nodeValue === 'number') {
    if (!Number.isFinite(nodeValue)) {
      // NaN/±Infinity is a modelling error, not a value.
      return failure(
        new UnexpectedNodeValueError({
          ruleName,
          metric,
          // Named by its value: its type, a number, says nothing.
          nodeValue: String(nodeValue),
        })
      )
    }

    return success({ ...rule, applicable: true, value: nodeValue })
  }

  if (typeof nodeValue === 'boolean' || typeof nodeValue === 'string') {
    return success({ ...rule, applicable: true, value: nodeValue })
  }

  if (nodeValue === null) {
    return success({ ...rule, applicable: false })
  }

  if (nodeValue === undefined) {
    return success({ ...rule, applicable: undefined })
  }

  return failure(
    new UnexpectedNodeValueError({
      ruleName,
      nodeValue: typeof nodeValue,
      metric,
    })
  )
}
