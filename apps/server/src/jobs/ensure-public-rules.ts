import { CURRENT_MODEL_VERSION } from '@nosgestesclimat/core/features/models/helpers/model-versions'
import { createResolvePublicRules } from '@nosgestesclimat/core/features/models/services/resolve-public-rules.service'
import type { Model } from '@nosgestesclimat/core/features/models/types/model'
import { createGetEngineForModel } from '@nosgestesclimat/core/features/simulation-computation/services/engine-registry.service'
import logger, { coreLogger } from '../logger.ts'

/**
 * Stores the Rule rows of the installed FR model.
 *
 * The worker only stores them as it computes simulations, so a fresh database
 * (a review app's) has none, and the Notion sync, which links each action to
 * its stored rule and never creates one, would drop every action.
 */
const CURRENT_FR_MODEL: Model = {
  region: 'FR',
  locale: 'fr',
  version: { publishedTag: CURRENT_MODEL_VERSION },
}

const main = async () => {
  try {
    const engine = await createGetEngineForModel({ logger: coreLogger })(
      CURRENT_FR_MODEL
    )
    const rules = await createResolvePublicRules()(engine, CURRENT_FR_MODEL)
    logger.info(`Public rules ensured (${rules.length})`)
    process.exit(0)
  } catch (e) {
    logger.error('Failed to ensure public rules', e)
    process.exit(1)
  }
}

main()
