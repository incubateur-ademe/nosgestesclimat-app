import type { PersonalizedAction } from '../types/action.ts'

/**
 * The actions whose assessment applies, the most impactful first and those
 * without a numeric impact last.
 */
export const toApplicableActionsByImpact = (
  actions: PersonalizedAction[]
): PersonalizedAction[] =>
  actions
    .filter((action) => action.assessment?.applicable)
    .sort(
      (a, b) =>
        (b.assessment?.impact ?? -Infinity) -
        (a.assessment?.impact ?? -Infinity)
    )
