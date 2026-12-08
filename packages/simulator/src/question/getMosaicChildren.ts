import type {
  DottedName,
  MosaiqueNode,
} from '@incubateur-ademe/nosgestesclimat'

interface Props {
  mosaicNode?: MosaiqueNode
  everyMosaicChildrenWithParent: Record<DottedName, DottedName[]>
  dottedName: DottedName
}

export function getMosaicChildren({
  mosaicNode,
  everyMosaicChildrenWithParent,
  dottedName,
}: Props) {
  if (!mosaicNode) {
    return {
      mosaicChildren: [],
      noneOption: undefined,
    }
  }

  const mosaicChildren = everyMosaicChildrenWithParent[dottedName]
  const noneOption = mosaicNode['option aucun']

  return {
    mosaicChildren,
    noneOption,
  }
}
