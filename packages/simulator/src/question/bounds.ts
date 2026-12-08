import type { DottedName, NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import type { Answer } from '../answers/answer.ts'
import type { SimulatorModel } from '../model/createModel.ts'

export const DEFAULT_FLOOR = 0
export const DEFAULT_CEILING = 1_000_000

/** A rule's floor and ceiling. A bound the model computes is not read yet. */
export function getRuleBounds(rule: NGCRuleNode | undefined): {
  floor: number
  ceiling: number
} {
  const floor = rule?.rawNode.plancher
  const ceiling = rule?.rawNode.plafond
  return {
    floor: typeof floor === 'number' ? floor : DEFAULT_FLOOR,
    ceiling: typeof ceiling === 'number' ? ceiling : DEFAULT_CEILING,
  }
}

export function isOutOfBounds(
  value: number,
  { floor, ceiling }: { floor: number; ceiling: number }
): boolean {
  return value < floor || value > ceiling
}

/** Return the question (or mosaic children) whose current numeric value is outside bounds. */
export function getOutOfBoundsQuestions({
  model,
  dottedName,
  answer,
  mosaicChildren,
}: {
  model: SimulatorModel
  dottedName: DottedName
  answer: Answer | undefined
  mosaicChildren: DottedName[]
}): DottedName[] {
  if (answer?.kind === 'number') {
    return typeof answer.value === 'number' &&
      isOutOfBounds(answer.value, getRuleBounds(model.getRule(dottedName)))
      ? [dottedName]
      : []
  }

  if (answer?.kind === 'numberMosaic') {
    return mosaicChildren.filter((child) => {
      const childValue = answer.children[child]
      return (
        typeof childValue === 'number' &&
        isOutOfBounds(childValue, getRuleBounds(model.getRule(child)))
      )
    })
  }

  return []
}
