import { getWarningId } from '@/helpers/question/getWarningId'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { QuestionView } from '@/publicodes-state/hooks/useQuestion/useQuestion'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import MosaicQuestion from './mosaic/MosaicQuestion'
import MosaicBooleanInput from './mosaic/mosaicQuestion/MosaicBooleanInput'

type MosaicView = Extract<
  QuestionView,
  { kind: 'selectMosaic' | 'numberMosaic' }
>

interface Props {
  question: DottedName
  firstInputId: string
  mosaic: MosaicView
}

export default function Mosaic({ question, firstInputId, mosaic }: Props) {
  const { t } = useClientTranslation()
  const { mosaicChildren, outOfBoundsQuestions, label } = mosaic

  return (
    <fieldset
      className={`grid w-[90%] auto-rows-fr items-stretch gap-2 md:w-full ${mosaicChildren.length <= 2 ? 'md:max-w-128 md:grid-cols-1' : 'md:grid-cols-2'} md:gap-4`}>
      <legend className="sr-only">{label ?? ''}</legend>
      {mosaicChildren.map((child, index) => {
        const childProps =
          mosaic.kind === 'numberMosaic'
            ? {
                kind: 'numberMosaic' as const,
                value: mosaic.children[child],
                onChange: (value: number | undefined) =>
                  mosaic.onChildChange(child, value),
              }
            : {
                kind: 'selectMosaic' as const,
                value: mosaic.children[child],
                onChange: (value: boolean) =>
                  mosaic.onChildChange(child, value),
              }

        return (
          <MosaicQuestion
            key={child}
            parentMosaic={question}
            question={child}
            index={index}
            firstInputId={firstInputId}
            warningId={
              outOfBoundsQuestions.includes(child)
                ? getWarningId(child)
                : undefined
            }
            {...childProps}
          />
        )
      })}
      {mosaic.noneOption && (
        <MosaicBooleanInput
          question={`${question} . aucun` as DottedName}
          title={
            mosaic.noneOption === 'non concerné'
              ? t('simulator.mosaic.notConcerned', 'Je ne suis pas concerné·e')
              : t('simulator.mosaic.noneOfTheseOptions', 'Aucun')
          }
          icons="❌"
          value={mosaic.none}
          setValue={mosaic.onNoneChange}
          index={mosaicChildren.length}
        />
      )}
    </fieldset>
  )
}
