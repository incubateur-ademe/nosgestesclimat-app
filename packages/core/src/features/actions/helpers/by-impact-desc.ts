import type { PersonalizedAction } from '../types/action.ts'

/**
 * Comparator ordering the most impactful actions first and those without a
 * numeric impact last.
 */
export const byImpactDesc = (a: PersonalizedAction, b: PersonalizedAction) =>
  (b.assessment?.impact ?? -Infinity) - (a.assessment?.impact ?? -Infinity)
