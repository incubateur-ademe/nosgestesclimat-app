import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Situation } from '../../types.ts'

interface Props {
  dottedName: DottedName
  situation: Situation
  mosaicChildren?: DottedName[]
}

export function isMissing({
  dottedName,
  situation,
  mosaicChildren = [],
}: Props): boolean {
  if (situation[dottedName] || situation[dottedName] === 0) {
    return false
  }
  if (
    mosaicChildren.find(
      (question) => situation[question] || situation[question] === 0
    )
  ) {
    return false
  }
  return true
}
