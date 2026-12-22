import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { JSX } from 'react'
import AirplaneTravelQuestion from './airplane/AirplaneTravelQuestion'
import { AIRPLANE_TRAVEL_ANNUAL_QUESTION } from './airplane/airplaneTravelQuestion/constants'
import HousingMembersABTest from './housingMembers/HousingMembersABTest'
import HousingSurfaceABTest from './HousingSurface'
import Plats from './Plats'
import Voiture from './Voiture'

interface Props {
  setDisplayedValue?: (value: string | undefined) => void
  setTempValue?: (value: number | undefined) => void
  tempValue?: number
}

type SpecialQuestionProps = Props & { question: DottedName }

const MEAL_RULENAME: DottedName =
  'alimentation . déjeuner et dîner . par semaine'
const CAR_RULENAME: DottedName = 'transport . voiture . km'
const HOUSING_SURFACE_RULENAME: DottedName = 'logement . surface'
const HOUSING_MEMBERS_RULENAME: DottedName = 'logement . habitants'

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
  [HOUSING_SURFACE_RULENAME]: (props: Props) => (
    <HousingSurfaceABTest
      key={HOUSING_SURFACE_RULENAME}
      question={HOUSING_SURFACE_RULENAME}
      {...props}
    />
  ),
  [HOUSING_MEMBERS_RULENAME]: (props: Props) => (
    <HousingMembersABTest
      key={HOUSING_MEMBERS_RULENAME}
      question={HOUSING_MEMBERS_RULENAME}
      {...props}
    />
  ),
  [AIRPLANE_TRAVEL_ANNUAL_QUESTION]: (props: Props) => (
    <AirplaneTravelQuestion
      key={AIRPLANE_TRAVEL_ANNUAL_QUESTION}
      question={AIRPLANE_TRAVEL_ANNUAL_QUESTION}
      {...props}
    />
  ),
}

export default specialQuestions
