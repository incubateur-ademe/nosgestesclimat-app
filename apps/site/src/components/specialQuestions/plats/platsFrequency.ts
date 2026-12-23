import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

const MEALS_PER_WEEK = 14

export const DISH_RULES = {
  vegetalien: 'alimentation . déjeuner et dîner . végétalien . saisie nombre',
  vegetarien: 'alimentation . déjeuner et dîner . végétarien . saisie nombre',
  viandeRouge:
    'alimentation . déjeuner et dîner . viande rouge . saisie nombre',
  viandeBlanche:
    'alimentation . déjeuner et dîner . viande blanche . saisie nombre',
  poissonGras:
    'alimentation . déjeuner et dîner . poisson gras . saisie nombre',
  poissonBlanc:
    'alimentation . déjeuner et dîner . poisson blanc . saisie nombre',
} as const satisfies Record<string, DottedName>

/** Rows shown to the user, in display order. */
export const FREQUENCY_ROWS = [
  'viandeRouge',
  'viandeBlanche',
  'poissonGras',
  'poissonBlanc',
] as const

export type FrequencyRow = (typeof FREQUENCY_ROWS)[number]

/**
 * Frequency buckets, in meals per week. `value` is what the model receives:
 * the middle of each bucket. The model then scales all dishes to 14 meals
 * (`nombre = 14 * saisie nombre / nombre repas saisis`). `getBucketForValue`
 * maps a stored value back to its bucket.
 */
export const FREQUENCY_BUCKETS = [
  { id: 'never', shortLabel: '0', value: 0 },
  { id: 'rarely', shortLabel: '< 1', value: 0.5 },
  { id: 'oneToTwo', shortLabel: '1-2', value: 1.5 },
  { id: 'threeToFive', shortLabel: '3-5', value: 4 },
  { id: 'sixToNine', shortLabel: '6-9', value: 7.5 },
  { id: 'tenToFourteen', shortLabel: '10-14', value: 12 },
] as const

export type FrequencyBucketId = (typeof FREQUENCY_BUCKETS)[number]['id']

export type Diet = 'omnivore' | 'vegetarien' | 'vegetalien'

export type FrequencySelection = Record<FrequencyRow, FrequencyBucketId | null>

export const EMPTY_SELECTION: FrequencySelection = {
  viandeRouge: null,
  viandeBlanche: null,
  poissonGras: null,
  poissonBlanc: null,
}

type DishChildren = Partial<Record<DottedName, number>>

function getBucketValue(id: FrequencyBucketId): number {
  return FREQUENCY_BUCKETS.find((bucket) => bucket.id === id)?.value ?? 0
}

/**
 * Builds the meal mosaic children from the frequency answers.
 * Rows left untouched count as zero meals, as in the model's mosaic inputs,
 * but stay unselected on screen. While no row is picked, `undefined` is
 * returned: nothing is written and the model's default values apply.
 */
export function buildDishChildren(
  diet: Diet,
  selection: FrequencySelection
): DishChildren | undefined {
  if (diet !== 'omnivore') {
    return {
      [DISH_RULES.vegetalien]: diet === 'vegetalien' ? MEALS_PER_WEEK : 0,
      [DISH_RULES.vegetarien]: diet === 'vegetarien' ? MEALS_PER_WEEK : 0,
      [DISH_RULES.viandeRouge]: 0,
      [DISH_RULES.viandeBlanche]: 0,
      [DISH_RULES.poissonGras]: 0,
      [DISH_RULES.poissonBlanc]: 0,
    }
  }

  const picked = FREQUENCY_ROWS.filter((row) => selection[row] !== null)
  if (picked.length === 0) return undefined

  const children: DishChildren = {}
  let meatAndFishMeals = 0
  for (const row of FREQUENCY_ROWS) {
    const bucketId = selection[row]
    const value = bucketId === null ? 0 : getBucketValue(bucketId)
    children[DISH_RULES[row]] = value
    meatAndFishMeals += value
  }

  // Remaining meals count as vegetarian. Above 14, the model scales down.
  children[DISH_RULES.vegetarien] = Math.max(
    0,
    MEALS_PER_WEEK - meatAndFishMeals
  )
  children[DISH_RULES.vegetalien] = 0

  return children
}

/** Maps a number of meals per week to the closest frequency bucket. */
export function getBucketForValue(value: number): FrequencyBucketId {
  if (value <= 0) return 'never'
  if (value < 1) return 'rarely'
  if (value < 2.5) return 'oneToTwo'
  if (value < 5.5) return 'threeToFive'
  if (value < 9.5) return 'sixToNine'
  return 'tenToFourteen'
}

/**
 * Restores the question's state from a saved answer, for instance when the
 * user comes back to the question.
 */
export function deriveStateFromChildren(children: DishChildren | undefined): {
  diet: Diet
  selection: FrequencySelection
} {
  const values = children ?? {}
  // An untouched mosaic drafts every child as `undefined`: only a real value counts.
  const hasAnswer = Object.values<number | undefined>(values).some(
    (value) => value !== undefined
  )

  if (!hasAnswer) return { diet: 'omnivore', selection: EMPTY_SELECTION }

  const meatAndFish = FREQUENCY_ROWS.map((row) => values[DISH_RULES[row]] ?? 0)
  const vegetalien = values[DISH_RULES.vegetalien] ?? 0
  const vegetarien = values[DISH_RULES.vegetarien] ?? 0

  if (
    meatAndFish.every((value) => value === 0) &&
    vegetalien + vegetarien > 0
  ) {
    return {
      diet: vegetalien > vegetarien ? 'vegetalien' : 'vegetarien',
      selection: EMPTY_SELECTION,
    }
  }

  const selection = { ...EMPTY_SELECTION }
  FREQUENCY_ROWS.forEach((row, index) => {
    const value = meatAndFish[index]
    // A row left at zero was never picked: it stays unselected on screen.
    selection[row] = value > 0 ? getBucketForValue(value) : null
  })

  return { diet: 'omnivore', selection }
}
