import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

export const AIRPLANE_TRAVEL_ANNUAL_QUESTION: DottedName =
  'transport . avion . vols annuels'
export const AIRPLANE_TRAVEL_AMORTIZED_QUESTION: DottedName =
  'transport . avion . vols amortis'

export const isAmortizedAirplaneTravelQuestion = (
  question: DottedName
): boolean => question === AIRPLANE_TRAVEL_AMORTIZED_QUESTION

export const getOtherAirplaneTravelQuestion = (
  question: DottedName
): DottedName =>
  isAmortizedAirplaneTravelQuestion(question)
    ? AIRPLANE_TRAVEL_ANNUAL_QUESTION
    : AIRPLANE_TRAVEL_AMORTIZED_QUESTION
