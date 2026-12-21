import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { SafeEvaluate } from '../types.ts'

const MOSAICS_WITH_CONDITIONAL_CHILDREN = new Set<DottedName>([
  'logement . chauffage . appoint',
  'logement . chauffage . bois . système',
])

/**
 * Filter the children of mosaics whose options the model disables conditionally;
 * other mosaic children stay displayed even when their option rule gates a footprint.
 */
export function getDisplayedMosaicChildren({
  mosaic,
  mosaicChildren,
  safeEvaluate,
}: {
  mosaic: DottedName
  mosaicChildren: DottedName[]
  safeEvaluate: SafeEvaluate
}): DottedName[] {
  if (!MOSAICS_WITH_CONDITIONAL_CHILDREN.has(mosaic)) {
    return mosaicChildren
  }
  return mosaicChildren.filter(
    (child) => safeEvaluate({ 'est non applicable': child })?.nodeValue !== true
  )
}
