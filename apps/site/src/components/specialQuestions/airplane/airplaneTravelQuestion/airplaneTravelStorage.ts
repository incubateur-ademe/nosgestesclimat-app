import { AirplaneTravelSchema } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.schema'
import * as v from 'valibot'
import { getSpecialQuestionStorageKey } from '../../shared/specialQuestionStorage'
import type { AirplaneTravels } from '../airplaneTravel/types'

export const getAirplaneTravelStorageKey = getSpecialQuestionStorageKey

export const AirplaneTravelsStorageSchema: v.GenericSchema<
  unknown,
  AirplaneTravels
> = v.pipe(
  v.array(v.unknown()),
  v.transform((travels) =>
    travels.filter((travel): travel is AirplaneTravels[number] =>
      v.is(AirplaneTravelSchema, travel)
    )
  )
)
