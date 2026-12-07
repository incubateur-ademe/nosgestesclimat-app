import { getFootprintSources } from '@nosgestesclimat/core/features/footprint-sources/services/get-footprint-sources.service'
import type { FootprintSources } from '@nosgestesclimat/core/features/footprint-sources/types/footprint-source'

import type { FootprintSourcesOption } from '@/helpers/server/model/simulationResult'

/**
 * The footprint sources of a simulation already read for the user, or null
 * when the page does not ask for them.
 */
export const loadFootprintSources = (
  options: FootprintSourcesOption,
  { simulationId, userId }: { simulationId: string; userId: string }
): Promise<FootprintSources> =>
  options.withFootprintSources
    ? getFootprintSources({ simulationId, userId, locale: options.locale })
    : Promise.resolve(null)
