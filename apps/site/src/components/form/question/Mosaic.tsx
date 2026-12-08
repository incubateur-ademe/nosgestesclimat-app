import { getWarningId } from '@/helpers/question/getWarningId'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { useRule } from '@/publicodes-state'
import type { QuestionOps } from '@/publicodes-state/hooks/useQuestion/useQuestion'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import MosaicQuestion from './mosaic/MosaicQuestion'
import MosaicBooleanInput from './mosaic/mosaicQuestion/MosaicBooleanInput'

type MosaicOps = Extract<QuestionOps, { kind: 'selectMosaic' | 'numberMosaic' }>

interface Props {
  question: DottedName
  questionsOfMosaic: DottedName[]
  firstInputId: string
  label: string
  /** The questions whose bound is exceeded (used to link each field to its warning) */
  overLimitQuestions?: DottedName[]
  ops: MosaicOps | undefined
}

export default function Mosaic({
  question,
  questionsOfMosaic,
  firstInputId,
  label,
  overLimitQuestions = [],
  ops,
}: Props) {
  const { aucunOption } = useRule(question)
  const { t } = useClientTranslation()

  const values = ops?.parts ?? {}
  const none = ops?.none ?? false

  const setValue = (
    part: DottedName,
    value: boolean | number | '' | undefined
  ) => {
    const next = value === '' ? undefined : value
    if (ops?.kind === 'selectMosaic') {
      ops.setValue(part, typeof next === 'boolean' ? next : undefined)
    } else if (ops?.kind === 'numberMosaic') {
      ops.setValue(part, typeof next === 'number' ? next : undefined)
    }
  }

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
              selected ? ops?.selectNone() : ops?.clearNone()
            }
            index={questionsOfMosaic.length}
          />
        )}
      </fieldset>
    </>
  )
}
