import { ModelStringSchema } from '@nosgestesclimat/core/features/models/types/model'
import { ComputedResultsSchema } from '@nosgestesclimat/core/features/simulations/validators/computed-results.schema'
import type { SimulationStatus } from '@nosgestesclimat/core/features/simulations/validators/simulation.schema'
import {
  FoldedStepsSchema,
  SituationSchema,
} from '@nosgestesclimat/core/features/simulations/validators/situation.schema'
import * as v from 'valibot'

export const CompleteMinorQuestionsPayloadSchema = v.strictObject({
  id: v.pipe(v.string(), v.uuid()),
  model: ModelStringSchema,
  status: v.literal('full_result_seen'),
  situation: SituationSchema,
  foldedSteps: FoldedStepsSchema,
  computedResults: ComputedResultsSchema,
})

type _CompleteMinorQuestionsPayload = v.InferInput<
  typeof CompleteMinorQuestionsPayloadSchema
>

export type CompleteMinorQuestionsPayload = Omit<
  _CompleteMinorQuestionsPayload,
  'status'
> & { status: SimulationStatus }
