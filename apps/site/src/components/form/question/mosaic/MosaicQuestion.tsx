'use client'

import { useRule } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import MosaicBooleanInput from './mosaicQuestion/MosaicBooleanInput'
import MosaicNumberInput from './mosaicQuestion/MosaicNumberInput'

interface Props {
  question: DottedName
  parentMosaic: DottedName
  index: number
  firstInputId: string
  value: number | boolean | undefined | '' | null
  setValue: (
    dottedName: DottedName,
    value: number | boolean | '' | undefined
  ) => void
  warningId?: string
}

export default function MosaicQuestion({
  question,
  parentMosaic,
  index,
  value,
  setValue,
  firstInputId,
  warningId,
}: Props) {
  const { kind, parent, isInactive } = useRule(question)

  const { title, icons, description } = useRule(parent)

  const maybeIdFirstInput = { ...(index === 0 ? { id: firstInputId } : {}) }

  return (
    <>
      {kind === 'number' && typeof value !== 'boolean' && (
        <MosaicNumberInput
          question={question}
          title={title}
          icons={icons}
          description={description}
          parentMosaic={parentMosaic}
          index={index}
          value={value}
          setValue={(value) => setValue(question, value)}
          warningId={warningId}
          {...maybeIdFirstInput}
        />
      )}
      {kind === 'boolean' && typeof value !== 'number' && value !== '' && (
        <MosaicBooleanInput
          question={question}
          title={title}
          icons={icons}
          description={description}
          value={value}
          setValue={(value) => {
            setValue(question, value)
          }}
          index={index}
          isInactive={isInactive}
          warningId={warningId}
          {...maybeIdFirstInput}
        />
      )}
    </>
  )
}
