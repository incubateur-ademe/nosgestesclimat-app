import type { ISOSupportedLanguage } from '../../geo/types/language.ts'
import { findLastFinishedSimulationByUserId } from '../../simulation-computation/repositories/simulation-computations.repository.ts'
import type { SimulationComputationStatus } from '../../simulation-computation/types/computation.ts'
import { buildActionPlan } from '../helpers/action-plan.ts'
import { byImpactDesc } from '../helpers/by-impact-desc.ts'
import {
  findAllVisiblePersonalizedActions,
  findVisibleApplicablePersonalizedActions,
} from '../repositories/actions.repository.ts'
import type { ActionPlan, PersonalizedAction } from '../types/action.ts'

/**
 * Assessment state of the user's latest finished simulation:
 * - a `SimulationComputationStatus` when that simulation has a computation row
 * - `'never-assessed'` when it has none (model unsupported at completion, or
 *   predating the computation feature) — it will never be computed
 * - `null` when the user has no finished simulation
 */
export type AssessmentStatus = SimulationComputationStatus | 'never-assessed'

/**
 * The actions catalogue personalized for the user's latest finished
 * simulation.
 */
export const getPersonalizedActionsCatalogue = async (
  userId: string | undefined,
  locale: ISOSupportedLanguage
): Promise<{
  assessmentStatus: AssessmentStatus | null
  actions: PersonalizedAction[]
  topActions: PersonalizedAction[]
  plan: ActionPlan | null
}> => {
  // Status and assessments must come from the same simulation, otherwise a
  // completed computation from an older simulation filters actions assessed
  // for another one, emptying the catalogue.
  const lastFinished = await findLastFinishedSimulationByUserId(userId)

  // No finished simulation -> all actions without assessments
  // Simulation whose model was never computed -> all actions without assessments
  // Simulation with assessment in progress -> all actions without assessments
  // Simulation with completed assessment -> only applicable actions, sorted by impact
  const actions =
    lastFinished?.computationStatus === 'completed'
      ? (
          await findVisibleApplicablePersonalizedActions({
            simulationId: lastFinished.simulationId,
            userId,
            locale,
            fallbackToDefaultLocale: true,
          })
        ).sort(byImpactDesc)
      : await findAllVisiblePersonalizedActions({
          simulationId: lastFinished?.simulationId,
          userId,
          locale,
          fallbackToDefaultLocale: true,
        })

  const committedActions = actions.filter(
    (action) => action.choice?.type === 'committed'
  )

  return {
    assessmentStatus:
      lastFinished === undefined
        ? null
        : (lastFinished.computationStatus ?? 'never-assessed'),
    actions,
    topActions: actions
      .filter((action) => typeof action.assessment?.impact === 'number')
      .slice(0, 3),
    plan: buildActionPlan(committedActions),
  }
}
