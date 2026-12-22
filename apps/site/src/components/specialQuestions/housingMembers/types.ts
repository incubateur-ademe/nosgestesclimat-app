export const PART_TIME_HOUSING_MEMBER_FREQUENCIES = [
  'threeQuarters',
  'half',
  'quarter',
  'weeksPerYear',
] as const

export type PartTimeHousingMemberFrequency =
  (typeof PART_TIME_HOUSING_MEMBER_FREQUENCIES)[number]

export interface PartTimeHousingMemberData {
  id: string
  frequency?: PartTimeHousingMemberFrequency
}

export const PART_TIME_FREQUENCY_WEIGHTS_IN_HUNDREDTHS: Record<
  PartTimeHousingMemberFrequency,
  number
> = {
  threeQuarters: 75,
  half: 50,
  quarter: 25,
  weeksPerYear: 10,
}
