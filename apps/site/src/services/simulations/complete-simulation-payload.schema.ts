import { ModelStringSchema } from '@nosgestesclimat/core/features/models/types/model'
import { COMPLETION_SIMULATION_STATUSES } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import { ComputedResultsSchema } from '@nosgestesclimat/core/features/simulations/validators/computed-results.schema'
import type { SimulationStatus } from '@nosgestesclimat/core/features/simulations/validators/simulation.schema'
import {
  FoldedStepsSchema,
  SituationSchema,
} from '@nosgestesclimat/core/features/simulations/validators/situation.schema'
import * as v from 'valibot'

export const CompleteSimulationPayloadSchema = v.strictObject({
  id: v.pipe(v.string(), v.uuid()),
  // The model the client ran the test with — migrated to the current version
  // when the client resumed an older simulation. Without it the completion
  // would judge computability from the persisted, possibly outdated model.
  model: ModelStringSchema,
  status: v.picklist(COMPLETION_SIMULATION_STATUSES),
  situation: SituationSchema,
  foldedSteps: FoldedStepsSchema,
  computedResults: ComputedResultsSchema,
})

type _CompleteSimulationPayload = v.InferInput<
  typeof CompleteSimulationPayloadSchema
>

/** What the client sends: status is runtime-known, so the input type is wider
 * than the schema. A status that cannot complete the major flow is rejected with
 * `invalid_payload` before the core service is reached. */
export type CompleteSimulationPayload = Omit<
  _CompleteSimulationPayload,
  'status'
> & { status: SimulationStatus }
