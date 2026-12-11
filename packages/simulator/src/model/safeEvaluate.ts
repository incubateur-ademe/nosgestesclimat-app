import type { EvaluatedNode, PublicodesExpression } from 'publicodes'
import { type Logger, toError } from '../logger.ts'
import type { Engine } from '../types.ts'

export function safeEvaluate(
  expr: PublicodesExpression,
  engineUsed: Engine,
  logger: Logger
): EvaluatedNode | null {
  let evaluation: EvaluatedNode | null = null
  try {
    evaluation = engineUsed.evaluate(expr)
  } catch (error) {
    // A throw here is a bug, not a graceful fallback: `error` level, and the
    // capture follows it. The expression stays out of the line — it can hold
    // answers.
    logger.error(toError(error), { scope: 'simulator.safeEvaluate' })
  }
  return evaluation
}

export const toNumericValue = (value: unknown): number =>
  Number(value) === value ? (value as number) : 0
