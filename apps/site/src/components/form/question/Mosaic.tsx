import { getWarningId } from '@/helpers/question/getWarningId'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { AnswerView, Simulator } from '@nosgestesclimat/simulator'
import MosaicQuestion from './mosaic/MosaicQuestion'
import MosaicBooleanInput from './mosaic/mosaicQuestion/MosaicBooleanInput'

type MosaicAnswerView = Extract<
  AnswerView,
  { kind: 'selectMosaic' | 'numberMosaic' }
>

type Question = ReturnType<Simulator['getQuestion']>

interface Props {
  question: DottedName
  firstInputId: string
  mosaic: MosaicAnswerView
  label: Question['label']
  noneOption: Question['noneOption']
  outOfBoundsQuestions: DottedName[]
}

export default function Mosaic({
  question,
  firstInputId,
  mosaic,
  label,
  noneOption,
  outOfBoundsQuestions,
}: Props) {
  const { t } = useClientTranslation()
  const { children } = mosaic

  return (
    <fieldset
      className={`grid w-[90%] auto-rows-fr items-stretch gap-2 md:w-full ${children.length <= 2 ? 'md:max-w-128 md:grid-cols-1' : 'md:grid-cols-2'} md:gap-4`}>
      <legend className="sr-only">{label ?? ''}</legend>
      {children.map((child, index) => (
        <MosaicQuestion
          key={child.dottedName}
          parentMosaic={question}
          child={child}
          index={index}
          firstInputId={firstInputId}
          warningId={
            outOfBoundsQuestions.includes(child.dottedName)
              ? getWarningId(child.dottedName)
              : undefined
          }
        />
      ))}
      {noneOption && (
        <MosaicBooleanInput
          question={`${question} . aucun` as DottedName}
          title={
            noneOption === 'non concerné'
              ? t('simulator.mosaic.notConcerned', 'Je ne suis pas concerné·e')
              : t('simulator.mosaic.noneOfTheseOptions', 'Aucun')
          }
          icons="❌"
          value={mosaic.none}
          setValue={mosaic.onNoneChange}
          index={children.length}
        />
      )}
    </fieldset>
  )
}
