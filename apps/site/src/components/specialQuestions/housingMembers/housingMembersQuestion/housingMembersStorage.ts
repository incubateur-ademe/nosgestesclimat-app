import * as v from 'valibot'
import { PART_TIME_HOUSING_MEMBER_FREQUENCIES } from '../partTimeHousingMember/types'
import type { HousingMembersState } from './housingMembersModel'
import { isHousingMembersStateWithinCapacity } from './housingMembersModel'

const HousingMembersDetailsSchema = v.strictObject({
  otherFullTimeMembers: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(0),
    v.maxValue(29)
  ),
  partTimeMembers: v.array(
    v.strictObject({
      id: v.pipe(v.string(), v.minLength(1)),
      frequency: v.optional(v.picklist(PART_TIME_HOUSING_MEMBER_FREQUENCIES)),
    })
  ),
})

export const HousingMembersStorageSchema: v.GenericSchema<
  unknown,
  HousingMembersState
> = v.pipe(
  HousingMembersDetailsSchema,
  v.check(
    ({ partTimeMembers }) =>
      new Set(partTimeMembers.map(({ id }) => id)).size ===
      partTimeMembers.length,
    'Housing member ids must be unique'
  ),
  v.check(
    isHousingMembersStateWithinCapacity,
    'Housing members exceed the maximum capacity'
  )
)
