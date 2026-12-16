import { actionFactory } from '@nosgestesclimat/core/features/actions/factories/action.factory'
import { ruleFactory } from '@nosgestesclimat/core/features/models/factories/rule.factory'
import { computedResultsFactory } from '@nosgestesclimat/core/features/simulations/factories/computed-results.factory'
import { ruleEvaluationFactory } from '@nosgestesclimat/core/features/simulations/factories/rule-evaluation.factory'
import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import {
  evaluateSimulationWith,
  footprintModel,
} from '@nosgestesclimat/core/features/simulations/test-utils/rule-evaluations'

/**
 * The carbon evaluations, in kg, stored by `seedEvaluatedSimulation`: the
 * footprint total (`bilan`) and some footprint source rules. Voiture, Avion,
 * Viande and Services sociétaux always show; the other sources only show above
 * zero, so Poisson is left out.
 */
const SEEDED_CARBON_EVALUATIONS = {
  bilan: 9000,
  'transport . voiture': 2000,
  'transport . avion': 1500,
  'services sociétaux': 1400,
  'logement . chauffage': 800,
  'page de fin . alimentation . part viande': 600,
  'divers . textile': 300,
  'page de fin . alimentation . part poisson': 0,
}

/** The footprint sources `seedEvaluatedSimulation` shows, largest first. */
export const SEEDED_FOOTPRINT_SOURCES = [
  'Voiture',
  'Avion',
  'Services sociétaux',
  'Chauffage (hors électricité)',
  'Viande',
  'Achats de vêtements',
] as const

/**
 * Seeds a completed simulation for the user, whose computation is completed
 * and whose carbon rule evaluations (SEEDED_CARBON_EVALUATIONS) are stored
 * through the evaluation write path, as the site worker would have: the
 * results pages show its footprint sources.
 */
export async function seedEvaluatedSimulation(userId: string) {
  const simulation = await simulationFactory
    .withStatus('full_result_seen')
    .params({
      userId,
      computedResults: computedResultsFactory
        .valid()
        .withCarboneBilan(SEEDED_CARBON_EVALUATIONS.bilan)
        .build(),
    })
    .withCompletedComputation()
    .create()

  await evaluateSimulationWith(
    simulation,
    footprintModel({ carbone: SEEDED_CARBON_EVALUATIONS })
  )

  return simulation
}

/** An action linked to the car footprint source, targeted */
export const SEEDED_CAR_ACTION = {
  ruleName: 'actions . mobilités . écoconduite',
  title: 'Économiser du carburant grâce à l’écoconduite',
  targeted: true,
} as const

/**
 * Seeds SEEDED_CAR_ACTION, published and applicable to the simulation: the
 * car footprint source shows it among its solutions.
 */
export async function seedApplicableCarAction(simulationId: string) {
  const { ruleName, title, targeted } = SEEDED_CAR_ACTION
  const rule = await ruleFactory.create({ name: ruleName })
  const action = await actionFactory
    .published()
    .create({ ruleId: rule.id, title, targeted, media: undefined })

  await ruleEvaluationFactory
    .rule(rule)
    .applicable(150)
    .create({ simulationId })

  return action
}
