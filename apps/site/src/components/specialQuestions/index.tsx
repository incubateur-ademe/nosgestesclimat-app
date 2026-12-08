import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { JSX } from 'react'
import Plats from './Plats'
import Voiture from './Voiture'

interface Props {
  setDisplayedValue?: (value: string | undefined) => void
  setTempValue?: (value: number | undefined) => void
  tempValue?: number
}

type SpecialQuestionProps = Props & { question: DottedName }

const PLAT_RULENAME: DottedName =
  'alimentation . déjeuner et dîner . par semaine'
const VOITURE_RULENAME: DottedName = 'transport . voiture . km'

const specialQuestions: Record<
  string,
  (props: SpecialQuestionProps) => JSX.Element
> = {
  [PLAT_RULENAME]: (props: Props) => (
    <Plats key={PLAT_RULENAME} question={PLAT_RULENAME} {...props} />
  ),
  [VOITURE_RULENAME]: (props: Props) => (
    <Voiture key={VOITURE_RULENAME} question={VOITURE_RULENAME} {...props} />
  ),
}

export default specialQuestions
