import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Entries, MissingVariables, SafeEvaluate } from '../types.ts'

/** Sum missing variables across all target rules. */
export function collectMissingVariables(
  targets: readonly DottedName[],
  evaluate: SafeEvaluate
): MissingVariables {
  const missingVariables = {} as MissingVariables
  for (const target of targets) {
    for (const [key, score] of Object.entries(
      evaluate(target)?.missingVariables ?? {}
    ) as Entries<MissingVariables>) {
      missingVariables[key] = (missingVariables[key] ?? 0) + score
    }
  }
  return missingVariables
}
