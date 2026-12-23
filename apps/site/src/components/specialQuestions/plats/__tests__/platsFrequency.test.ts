import { describe, expect, it } from 'vitest'
import {
  DISH_RULES,
  EMPTY_SELECTION,
  buildDishChildren,
  deriveStateFromChildren,
  getBucketForValue,
  type FrequencySelection,
} from '../platsFrequency'

const fullSelection: FrequencySelection = {
  viandeRouge: 'oneToTwo',
  viandeBlanche: 'threeToFive',
  poissonGras: 'rarely',
  poissonBlanc: 'oneToTwo',
}

describe('buildDishChildren', () => {
  it('returns undefined while no row is picked', () => {
    expect(buildDishChildren('omnivore', EMPTY_SELECTION)).toBeUndefined()
  })

  it('writes zero for the rows left untouched', () => {
    expect(
      buildDishChildren('omnivore', {
        ...EMPTY_SELECTION,
        viandeRouge: 'threeToFive',
      })
    ).toEqual({
      [DISH_RULES.viandeRouge]: 4,
      [DISH_RULES.viandeBlanche]: 0,
      [DISH_RULES.poissonGras]: 0,
      [DISH_RULES.poissonBlanc]: 0,
      [DISH_RULES.vegetarien]: 10,
      [DISH_RULES.vegetalien]: 0,
    })
  })

  it('writes the middle of each bucket and counts the remaining meals as vegetarian', () => {
    expect(buildDishChildren('omnivore', fullSelection)).toEqual({
      [DISH_RULES.viandeRouge]: 1.5,
      [DISH_RULES.viandeBlanche]: 4,
      [DISH_RULES.poissonGras]: 0.5,
      [DISH_RULES.poissonBlanc]: 1.5,
      [DISH_RULES.vegetarien]: 6.5,
      [DISH_RULES.vegetalien]: 0,
    })
  })

  it('never writes a negative number of vegetarian meals', () => {
    const children = buildDishChildren('omnivore', {
      viandeRouge: 'tenToFourteen',
      viandeBlanche: 'sixToNine',
      poissonGras: 'never',
      poissonBlanc: 'never',
    })
    expect(children?.[DISH_RULES.vegetarien]).toBe(0)
  })

  it('writes 14 vegetarian meals for a vegetarian diet, whatever the rows', () => {
    expect(buildDishChildren('vegetarien', fullSelection)).toMatchObject({
      [DISH_RULES.vegetarien]: 14,
      [DISH_RULES.vegetalien]: 0,
      [DISH_RULES.viandeRouge]: 0,
    })
  })

  it('writes 14 vegan meals for a vegan diet', () => {
    expect(buildDishChildren('vegetalien', EMPTY_SELECTION)).toMatchObject({
      [DISH_RULES.vegetalien]: 14,
      [DISH_RULES.vegetarien]: 0,
    })
  })
})

describe('getBucketForValue', () => {
  it.each([
    [0, 'never'],
    [0.5, 'rarely'],
    [1, 'oneToTwo'],
    [2, 'oneToTwo'],
    [4, 'threeToFive'],
    [7, 'sixToNine'],
    [12, 'tenToFourteen'],
    [21, 'tenToFourteen'],
  ])('maps %s meals to %s', (value, bucket) => {
    expect(getBucketForValue(value)).toBe(bucket)
  })
})

describe('deriveStateFromChildren', () => {
  it('starts empty when there is no answer', () => {
    expect(deriveStateFromChildren(undefined)).toEqual({
      diet: 'omnivore',
      selection: EMPTY_SELECTION,
    })
  })

  it('starts empty when the mosaic only drafts its children', () => {
    expect(
      deriveStateFromChildren({
        [DISH_RULES.viandeRouge]: undefined,
        [DISH_RULES.viandeBlanche]: undefined,
        [DISH_RULES.poissonGras]: undefined,
        [DISH_RULES.poissonBlanc]: undefined,
        [DISH_RULES.vegetarien]: undefined,
        [DISH_RULES.vegetalien]: undefined,
      })
    ).toEqual({ diet: 'omnivore', selection: EMPTY_SELECTION })
  })

  it('restores the rows from a saved answer', () => {
    expect(
      deriveStateFromChildren(buildDishChildren('omnivore', fullSelection))
    ).toEqual({ diet: 'omnivore', selection: fullSelection })
  })

  it('leaves the rows written as zero unselected', () => {
    expect(
      deriveStateFromChildren({
        [DISH_RULES.viandeRouge]: 4,
        [DISH_RULES.viandeBlanche]: 0,
        [DISH_RULES.poissonGras]: 0,
        [DISH_RULES.poissonBlanc]: 0,
        [DISH_RULES.vegetarien]: 10,
        [DISH_RULES.vegetalien]: 0,
      })
    ).toEqual({
      diet: 'omnivore',
      selection: {
        viandeRouge: 'threeToFive',
        viandeBlanche: null,
        poissonGras: null,
        poissonBlanc: null,
      },
    })
  })

  it('restores a vegan diet', () => {
    expect(
      deriveStateFromChildren(buildDishChildren('vegetalien', EMPTY_SELECTION))
        .diet
    ).toBe('vegetalien')
  })

  it('maps an answer from the former mosaic to the closest buckets', () => {
    expect(
      deriveStateFromChildren({
        [DISH_RULES.viandeRouge]: 6,
        [DISH_RULES.viandeBlanche]: 6,
        [DISH_RULES.poissonGras]: 1,
        [DISH_RULES.poissonBlanc]: 1,
        [DISH_RULES.vegetarien]: 0,
        [DISH_RULES.vegetalien]: 0,
      }).selection
    ).toEqual({
      viandeRouge: 'sixToNine',
      viandeBlanche: 'sixToNine',
      poissonGras: 'oneToTwo',
      poissonBlanc: 'oneToTwo',
    })
  })
})
