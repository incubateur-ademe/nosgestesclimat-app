import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

export function getExtendedFoldedSteps({
  foldedSteps,
  everyMosaicChildrenWithParent,
}: {
  foldedSteps: DottedName[]
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
}): DottedName[] {
  return foldedSteps
    .map((foldedStep) => {
      const questionsOfMosaic = everyMosaicChildrenWithParent[foldedStep] || []
      return questionsOfMosaic.length > 0 ? questionsOfMosaic : foldedStep
    })
    .flat()
}
