import { describe, expect, it } from 'vitest'
import {
  calculateHousingMembers,
  canAddPartTimeMember,
  formatHousingMembersPersonalShare,
  formatHousingMembersTotal,
  getDisabledPartTimeFrequencies,
  getInitialHousingMembersState,
  getMaxOtherFullTimeMembers,
  isHousingMembersStateWithinCapacity,
} from '../housingMembersModel'

describe('housingMembersModel', () => {
  it('counts the respondent as one person', () => {
    expect(
      calculateHousingMembers({ otherFullTimeMembers: 0, partTimeMembers: [] })
    ).toEqual({
      isComplete: true,
      total: 1,
      personalSharePercent: 100,
      totalInHundredths: 100,
    })
  })

  it('counts the respondent plus two full-time members as three people', () => {
    expect(
      calculateHousingMembers({ otherFullTimeMembers: 2, partTimeMembers: [] })
    ).toEqual({
      isComplete: true,
      total: 3,
      personalSharePercent: 33,
      totalInHundredths: 300,
    })
  })

  it('adds full-time and weighted part-time members', () => {
    expect(
      calculateHousingMembers({
        otherFullTimeMembers: 0,
        partTimeMembers: [
          { id: 'member-0', frequency: 'half' },
          { id: 'member-1', frequency: 'half' },
        ],
      })
    ).toEqual({
      isComplete: true,
      total: 2,
      personalSharePercent: 50,
      totalInHundredths: 200,
    })

    expect(
      calculateHousingMembers({
        otherFullTimeMembers: 1,
        partTimeMembers: [
          { id: 'member-0', frequency: 'threeQuarters' },
          { id: 'member-1', frequency: 'quarter' },
        ],
      })
    ).toEqual({
      isComplete: true,
      total: 3,
      personalSharePercent: 33,
      totalInHundredths: 300,
    })
  })

  it('is incomplete when a member has no frequency', () => {
    expect(
      calculateHousingMembers({
        otherFullTimeMembers: 1,
        partTimeMembers: [{ id: 'member-0' }],
      })
    ).toEqual({ isComplete: false })
  })

  it('formats totals and shares for display', () => {
    expect(formatHousingMembersTotal(3.5)).toBe('3,5')
    expect(formatHousingMembersTotal(2)).toBe('2')
    expect(formatHousingMembersTotal(2.35)).toBe('2,35')
    expect(formatHousingMembersPersonalShare(3.5)).toBe('29 %')
  })

  it('initializes from an integer scalar or keeps a fractional scalar unchanged', () => {
    expect(getInitialHousingMembersState(undefined)).toEqual({
      otherFullTimeMembers: 0,
      partTimeMembers: [],
    })
    expect(getInitialHousingMembersState(2)).toEqual({
      otherFullTimeMembers: 1,
      partTimeMembers: [],
    })
    expect(getInitialHousingMembersState(2.5)).toEqual({
      otherFullTimeMembers: 0,
      partTimeMembers: [],
      inheritedTotal: 2.5,
    })
  })

  it('keeps the total within the maximum of thirty people', () => {
    expect(
      getMaxOtherFullTimeMembers({
        otherFullTimeMembers: 0,
        partTimeMembers: [{ id: 'member-0', frequency: 'half' }],
      })
    ).toBe(28)

    expect(
      canAddPartTimeMember({
        otherFullTimeMembers: 29,
        partTimeMembers: [],
      })
    ).toBe(false)

    expect(
      canAddPartTimeMember({
        otherFullTimeMembers: 28,
        partTimeMembers: [],
      })
    ).toBe(true)
  })

  it('disables frequencies that would exceed the maximum', () => {
    const members = Array.from({ length: 9 }, (_, index) => ({
      id: `member-${index}`,
    }))

    expect(
      getDisabledPartTimeFrequencies(
        { otherFullTimeMembers: 28, partTimeMembers: members },
        'member-0'
      )
    ).toEqual(['threeQuarters', 'half', 'quarter'])
  })

  it('rejects states above capacity', () => {
    expect(
      isHousingMembersStateWithinCapacity({
        otherFullTimeMembers: 28,
        partTimeMembers: Array.from({ length: 10 }, (_, index) => ({
          id: `member-${index}`,
        })),
      })
    ).toBe(true)
    expect(
      isHousingMembersStateWithinCapacity({
        otherFullTimeMembers: 29,
        partTimeMembers: [{ id: 'member-0', frequency: 'weeksPerYear' }],
      })
    ).toBe(false)
  })
})
