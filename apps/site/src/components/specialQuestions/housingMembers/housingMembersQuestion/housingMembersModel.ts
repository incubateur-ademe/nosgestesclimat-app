import {
  PART_TIME_FREQUENCY_WEIGHTS_IN_HUNDREDTHS,
  PART_TIME_HOUSING_MEMBER_FREQUENCIES,
  type PartTimeHousingMemberData,
  type PartTimeHousingMemberFrequency,
} from '../partTimeHousingMember/types'

export const RESPONDENT_COUNT_IN_HUNDREDTHS = 100
export const MAX_HOUSING_MEMBERS_IN_HUNDREDTHS = 3_000
export const MAX_OTHER_FULL_TIME_MEMBERS = 29
export const MIN_PART_TIME_MEMBER_WEIGHT_IN_HUNDREDTHS = 10

export interface HousingMembersDetails {
  otherFullTimeMembers: number
  partTimeMembers: PartTimeHousingMemberData[]
}

export interface HousingMembersState extends HousingMembersDetails {
  /** Non-persisted fractional value inherited from a legacy scalar answer. */
  inheritedTotal?: number
}

export type HousingMembersCalculation =
  | {
      isComplete: true
      total: number
      personalSharePercent: number
      totalInHundredths: number
    }
  | { isComplete: false }

export function calculateHousingMembers(
  details: HousingMembersDetails
): HousingMembersCalculation {
  const partTimeWeights = details.partTimeMembers.map(getSelectedWeight)
  if (partTimeWeights.some((weight) => weight === undefined)) {
    return { isComplete: false }
  }

  const totalInHundredths =
    RESPONDENT_COUNT_IN_HUNDREDTHS +
    details.otherFullTimeMembers * 100 +
    partTimeWeights.reduce<number>((sum, weight) => sum + (weight ?? 0), 0)
  const total = totalInHundredths / 100

  return {
    isComplete: true,
    total,
    personalSharePercent: Math.round(100 / total),
    totalInHundredths,
  }
}

export function getInitialHousingMembersState(
  answer: number | undefined
): HousingMembersState {
  if (typeof answer !== 'number' || !Number.isFinite(answer)) {
    return { otherFullTimeMembers: 0, partTimeMembers: [] }
  }

  if (Number.isInteger(answer) && answer >= 1 && answer <= 30) {
    return { otherFullTimeMembers: answer - 1, partTimeMembers: [] }
  }

  return {
    otherFullTimeMembers: 0,
    partTimeMembers: [],
    inheritedTotal: answer,
  }
}

export function getMaxOtherFullTimeMembers(
  details: HousingMembersDetails
): number {
  const reservedPartTimeWeight = details.partTimeMembers.reduce(
    (sum, member) => sum + getReservedWeight(member),
    0
  )
  const available =
    MAX_HOUSING_MEMBERS_IN_HUNDREDTHS -
    RESPONDENT_COUNT_IN_HUNDREDTHS -
    reservedPartTimeWeight

  return Math.max(
    0,
    Math.min(MAX_OTHER_FULL_TIME_MEMBERS, Math.floor(available / 100))
  )
}

export function canAddPartTimeMember(details: HousingMembersDetails): boolean {
  const reservedWeight = details.partTimeMembers.reduce(
    (sum, member) => sum + getReservedWeight(member),
    0
  )
  const totalWithNewMember =
    RESPONDENT_COUNT_IN_HUNDREDTHS +
    details.otherFullTimeMembers * 100 +
    reservedWeight +
    MIN_PART_TIME_MEMBER_WEIGHT_IN_HUNDREDTHS

  return totalWithNewMember <= MAX_HOUSING_MEMBERS_IN_HUNDREDTHS
}

export function getDisabledPartTimeFrequencies(
  details: HousingMembersDetails,
  memberId: string
): PartTimeHousingMemberFrequency[] {
  const reservedByOtherMembers = details.partTimeMembers.reduce(
    (sum, member) =>
      member.id === memberId ? sum : sum + getReservedWeight(member),
    0
  )
  const totalWithoutTarget =
    RESPONDENT_COUNT_IN_HUNDREDTHS +
    details.otherFullTimeMembers * 100 +
    reservedByOtherMembers

  return PART_TIME_HOUSING_MEMBER_FREQUENCIES.filter(
    (frequency) =>
      totalWithoutTarget +
        PART_TIME_FREQUENCY_WEIGHTS_IN_HUNDREDTHS[frequency] >
      MAX_HOUSING_MEMBERS_IN_HUNDREDTHS
  )
}

export function isHousingMembersStateWithinCapacity(
  details: HousingMembersDetails
): boolean {
  const reservedPartTimeWeight = details.partTimeMembers.reduce(
    (sum, member) => sum + getReservedWeight(member),
    0
  )

  return (
    RESPONDENT_COUNT_IN_HUNDREDTHS +
      details.otherFullTimeMembers * 100 +
      reservedPartTimeWeight <=
    MAX_HOUSING_MEMBERS_IN_HUNDREDTHS
  )
}

export function formatHousingMembersTotal(total: number): string {
  return total.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
}

export function formatHousingMembersPersonalShare(total: number): string {
  return `${Math.round(100 / total)} %`
}

function getReservedWeight(member: PartTimeHousingMemberData): number {
  return getSelectedWeight(member) ?? MIN_PART_TIME_MEMBER_WEIGHT_IN_HUNDREDTHS
}

function getSelectedWeight(
  member: PartTimeHousingMemberData
): number | undefined {
  return member.frequency
    ? PART_TIME_FREQUENCY_WEIGHTS_IN_HUNDREDTHS[member.frequency]
    : undefined
}
