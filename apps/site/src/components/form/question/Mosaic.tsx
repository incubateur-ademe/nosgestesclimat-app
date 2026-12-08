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
  questionsOfMosaic: DottedName[]
  firstInputId: string
  label: string
  /** The questions whose bound is exceeded (used to link each field to its warning) */
  overLimitQuestions?: DottedName[]
  mosaic: MosaicView
}

export default function Mosaic({
  question,
  questionsOfMosaic,
  firstInputId,
  label,
  overLimitQuestions = [],
  mosaic,
}: Props) {
  const { t } = useClientTranslation()

  return (
    <fieldset
      className={`grid w-[90%] auto-rows-fr items-stretch gap-2 md:w-full ${questionsOfMosaic.length <= 2 ? 'md:max-w-128 md:grid-cols-1' : 'md:grid-cols-2'} md:gap-4`}>
      <legend className="sr-only">{label}</legend>
      {questionsOfMosaic.map((questionOfMosaic, index) => {
        const shared = {
          parentMosaic: question,
          question: questionOfMosaic,
          index,
          firstInputId,
          warningId: overLimitQuestions.includes(questionOfMosaic)
            ? getWarningId(questionOfMosaic)
            : undefined,
        }

        return mosaic.kind === 'numberMosaic' ? (
          <MosaicQuestion
            key={questionOfMosaic}
            {...shared}
            kind="numberMosaic"
            value={mosaic.parts[questionOfMosaic]}
            onChange={(value) => mosaic.onPartChange(questionOfMosaic, value)}
          />
        ) : (
          <MosaicQuestion
            key={questionOfMosaic}
            {...shared}
            kind="selectMosaic"
            value={mosaic.parts[questionOfMosaic]}
            onChange={(value) => mosaic.onPartChange(questionOfMosaic, value)}
          />
        )
      })}
      {mosaic.aucunOption && (
        <MosaicBooleanInput
          question={`${question} . aucun` as DottedName}
          title={
            mosaic.aucunOption === 'non concerné'
              ? t('simulator.mosaic.notConcerned', 'Je ne suis pas concerné·e')
              : t('simulator.mosaic.noneOfTheseOptions', 'Aucun')
          }
          icons="❌"
          value={mosaic.none}
          setValue={mosaic.onNoneChange}
          index={questionsOfMosaic.length}
        />
      )}
    </fieldset>
  )
}
