import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { SafeEvaluate } from '../types.ts'

const CONDITIONAL_MOSAIC_CHILDREN = new Set<DottedName>([
  'logement . chauffage . appoint . électricité . présent',
  'logement . chauffage . appoint . bois . présent',
  'logement . chauffage . bois . système . chaudière bûches . présent',
  'logement . chauffage . bois . système . chaudière granulés . présent',
])

/**
 * Keep the conditionally displayed children the model enables; the other
 * children stay displayed even when their option rule gates a footprint.
 */
export function getDisplayedMosaicChildren({
  mosaicChildren,
  safeEvaluate,
}: {
  mosaicChildren: DottedName[]
  safeEvaluate: SafeEvaluate
}): DottedName[] {
  return mosaicChildren.filter(
    (child) =>
      !CONDITIONAL_MOSAIC_CHILDREN.has(child) ||
      safeEvaluate({ 'est non applicable': child })?.nodeValue !== true
  )
}
