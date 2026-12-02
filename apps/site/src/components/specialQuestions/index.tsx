import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { JSX } from 'react'
import HousingSurfaceABTest from './HousingSurface'
import Plats from './Plats'
import Textile from './Textile'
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
const TEXTILE_RULENAME: DottedName = 'divers . textile . volume'
const HOUSING_SURFACE_RULENAME: DottedName = 'logement . surface'

const specialQuestions: Record<
  string,
  (props: SpecialQuestionProps) => JSX.Element
> = {
  [MEAL_RULENAME]: (props: Props) => (
    <Plats key={MEAL_RULENAME} question={MEAL_RULENAME} {...props} />
  ),
  [CAR_RULENAME]: (props: Props) => (
    <Voiture key={CAR_RULENAME} question={CAR_RULENAME} {...props} />
  ),
  [CLOTHING_RULENAME]: (props: Props) => (
    <Textile key={CLOTHING_RULENAME} question={CLOTHING_RULENAME} {...props} />
  ),
  [HOUSING_SURFACE_RULENAME]: (props: Props) => (
    <HousingSurfaceABTest
      key={HOUSING_SURFACE_RULENAME}
      question={HOUSING_SURFACE_RULENAME}
      {...props}
    />
  ),
}

export default specialQuestions
