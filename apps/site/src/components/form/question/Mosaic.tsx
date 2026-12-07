import { getWarningId } from '@/helpers/question/getWarningId'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useRule } from '@/publicodes-state'
import { setNone, setPart } from '@/publicodes-state/draft/coupling'
import type { Draft } from '@/publicodes-state/draft/store'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import MosaicQuestion from './mosaic/MosaicQuestion'
import MosaicBooleanInput from './mosaic/mosaicQuestion/MosaicBooleanInput'

interface Props {
  question: DottedName
  questionsOfMosaic: DottedName[]
  firstInputId: string
  label: string
  /** The questions whose bound is exceeded (used to link each field to its warning) */
  overLimitQuestions?: DottedName[]
  draft: Draft | undefined
  setDraft: (value: Draft) => void
}

export default function Mosaic({
  question,
  questionsOfMosaic,
  firstInputId,
  label,
  overLimitQuestions = [],
  draft,
  setDraft,
}: Props) {
  const { kind, aucunOption } = useRule(question)
  const { t } = useClientTranslation()

  const mosaicKind = kind === 'numberMosaic' ? 'numberMosaic' : 'selectMosaic'
  const mosaic =
    draft &&
    draft !== 'clear' &&
    (draft.kind === 'selectMosaic' || draft.kind === 'numberMosaic')
      ? draft
      : undefined
  const values = mosaic?.parts ?? {}
  const none = mosaic?.none ?? false

  const setValue = (
    part: DottedName,
    value: boolean | number | '' | undefined
  ) =>
    setDraft(
      setPart(
        mosaicKind,
        draft,
        questionsOfMosaic,
        part,
        value === '' ? undefined : value
      )
    )

  return (
    <>
      <fieldset
        className={`grid w-[90%] auto-rows-fr items-stretch gap-2 md:w-full ${questionsOfMosaic.length <= 2 ? 'md:max-w-128 md:grid-cols-1' : 'md:grid-cols-2'} md:gap-4`}>
        <legend className="sr-only">{label}</legend>
        {questionsOfMosaic.map((questionOfMosaic, index) => (
          <MosaicQuestion
            key={questionOfMosaic}
            parentMosaic={question}
            question={questionOfMosaic}
            index={index}
            firstInputId={firstInputId}
            value={values[questionOfMosaic]}
            setValue={setValue}
            warningId={
              overLimitQuestions.includes(questionOfMosaic)
                ? getWarningId(questionOfMosaic)
                : undefined
            }
          />
        ))}
        {aucunOption && (
          <MosaicBooleanInput
            question={`${question} . aucun` as DottedName}
            title={
              aucunOption === 'non concerné'
                ? t(
                    'simulator.mosaic.notConcerned',
                    'Je ne suis pas concerné·e'
                  )
                : t('simulator.mosaic.noneOfTheseOptions', 'Aucun')
            }
            icons="❌"
            value={none}
            setValue={(selected: boolean) =>
              setDraft(setNone(mosaicKind, selected))
            }
            index={questionsOfMosaic.length}
          />
        )}
      </fieldset>
    </>
  )
}
