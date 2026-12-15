'use client'

import { useRule } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { MosaicChildView } from '@nosgestesclimat/simulator'
import MosaicBooleanInput from './mosaicQuestion/MosaicBooleanInput'
import MosaicNumberInput from './mosaicQuestion/MosaicNumberInput'

interface Props {
  child: MosaicChildView
  parentMosaic: DottedName
  index: number
  firstInputId: string
  warningId?: string
}

export default function MosaicQuestion({
  child,
  parentMosaic,
  index,
  firstInputId,
  warningId,
}: Props) {
  const { parent, isInactive } = useRule(child.dottedName)
  const { title, icons, description } = useRule(parent)

  const maybeIdFirstInput = { ...(index === 0 ? { id: firstInputId } : {}) }

  if (child.kind === 'numberMosaic') {
    return (
      <MosaicNumberInput
        question={child.dottedName}
        title={title}
        icons={icons}
        description={description}
        parentMosaic={parentMosaic}
        index={index}
        value={child.value}
        setValue={child.onChange}
        warningId={warningId}
        {...maybeIdFirstInput}
      />
    )
  }

  return (
    <MosaicBooleanInput
      question={child.dottedName}
      title={title}
      icons={icons}
      description={description}
      value={child.value}
      setValue={child.onChange}
      index={index}
      isInactive={isInactive}
      warningId={warningId}
      {...maybeIdFirstInput}
    />
  )
}
