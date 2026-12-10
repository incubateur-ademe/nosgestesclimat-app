import { env } from '@/env/server'
import {
  fetchImpactCo2Values,
  type FindImpactCo2Values,
  type ImpactCo2Slug,
  type ImpactCo2Values,
} from '@nosgestesclimat/core/features/impact-co2/client'
import { ImpactCo2RequestFailedError } from '@nosgestesclimat/core/features/impact-co2/errors'
import { failure, success } from '@nosgestesclimat/core/lib/result'
import { cacheLife } from 'next/cache'

/**
 * Fetched at most once a day and shared by every visitor: the values carry no
 * data about the current user.
 *
 * Throws on failure: a cached value must be serialisable, which a `failure`
 * holding an Error is not, and a throw is not cached, so the next read retries.
 */
async function findCachedImpactCo2Values(
  slugs: ImpactCo2Slug[]
): Promise<ImpactCo2Values> {
  'use cache'
  cacheLife('days')

  const result = await fetchImpactCo2Values(slugs, {
    apiKey: env.IMPACT_CO2_API_KEY,
  })
  if (!result.success) throw result.error
  return result.data
}

/**
 * The Impact CO₂ reader the site injects into core. A cache function can't be
 * injected instead: a function passed into a `'use cache'` scope is an opaque
 * reference the cached body can't call.
 */
export const findImpactCo2Values: FindImpactCo2Values = async (slugs) => {
  try {
    // Sorted, so the same slugs in another order hit the same cache entry.
    return success(await findCachedImpactCo2Values([...slugs].sort()))
  } catch (error) {
    return failure(
      error instanceof ImpactCo2RequestFailedError
        ? error
        : new ImpactCo2RequestFailedError({
            message: 'Impact CO₂ values could not be read',
            cause: error,
          })
    )
  }
}
