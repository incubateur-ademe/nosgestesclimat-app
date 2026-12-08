import type { DottedName, NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import { type Logger, toError } from '../logger.ts'
import type { Engine } from '../types.ts'

export function safeGetRule(
  ruleName: DottedName,
  engineUsed: Engine,
  logger: Logger
): NGCRuleNode | null {
  let rule = null
  try {
    rule = engineUsed.getRule(ruleName)
  } catch (error) {
    // A rule that does not resolve is a bug, so the level captures it. The name
    // is model vocabulary, not an answer: it can name the failure.
    logger.error(toError(error), {
      scope: 'simulator.safeGetRule',
      rule: ruleName,
    })
  }
  return rule
}
