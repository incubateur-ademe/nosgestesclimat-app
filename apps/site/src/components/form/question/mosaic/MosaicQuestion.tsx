'use client'

import { useRule } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import MosaicBooleanInput from './mosaicQuestion/MosaicBooleanInput'
import MosaicNumberInput from './mosaicQuestion/MosaicNumberInput'

type Props = {
  question: DottedName
  parentMosaic: DottedName
  index: number
  firstInputId: string
  warningId?: string
} & (
  | {
      kind: 'numberMosaic'
      value: number | undefined
      onChange: (value: number | undefined) => void
    }
  | {
      kind: 'selectMosaic'
      value: boolean | undefined
      onChange: (value: boolean) => void
    }
)

export default function MosaicQuestion(props: Props) {
  const { question, parentMosaic, index, firstInputId, warningId } = props
  const { parent, isInactive } = useRule(question)
  const { title, icons, description } = useRule(parent)

  const maybeIdFirstInput = { ...(index === 0 ? { id: firstInputId } : {}) }

  if (props.kind === 'numberMosaic') {
    return (
      <MosaicNumberInput
        question={question}
        title={title}
        icons={icons}
        description={description}
        parentMosaic={parentMosaic}
        index={index}
        value={props.value}
        setValue={props.onChange}
        warningId={warningId}
        {...maybeIdFirstInput}
      />
    )
  }

  return (
    <MosaicBooleanInput
      question={question}
      title={title}
      icons={icons}
      description={description}
      value={props.value}
      setValue={props.onChange}
      index={index}
      isInactive={isInactive}
      warningId={warningId}
      {...maybeIdFirstInput}
    />
  )
}
