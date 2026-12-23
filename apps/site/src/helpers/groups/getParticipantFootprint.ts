import { carboneMetric } from '@/constants/model/metric'
import type { Participant } from '@/types/groups'

/**
 * Reads a participant's carbon footprint, or `undefined` when they have none.
 *
 * `ComputedResults` is typed as a total record, but simulations persisted
 * before a metric existed carry only the metrics of their time — hence the
 * widening, kept here so that callers get an honest `number | undefined`.
 */
export const getParticipantFootprint = ({
  simulation,
}: Participant): number | undefined =>
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  simulation.computedResults[carboneMetric]?.bilan
