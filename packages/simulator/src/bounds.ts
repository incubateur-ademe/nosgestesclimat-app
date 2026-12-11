import type { NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'

export const DEFAULT_PLANCHER = 0
export const DEFAULT_PLAFOND = 1_000_000

/** A rule's floor and ceiling. A bound the model computes is not read yet. */
export function getRuleBounds(rule: NGCRuleNode | undefined): {
  plancher: number
  plafond: number
} {
  const plancher = rule?.rawNode.plancher
  const plafond = rule?.rawNode.plafond
  return {
    plancher: typeof plancher === 'number' ? plancher : DEFAULT_PLANCHER,
    plafond: typeof plafond === 'number' ? plafond : DEFAULT_PLAFOND,
  }
}

export function isOutOfBounds(
  value: number,
  { plancher, plafond }: { plancher: number; plafond: number }
): boolean {
  return value < plancher || value > plafond
}
