import { env } from '@/env/server'
import { createFetchManyEcv } from '@nosgestesclimat/core/features/impact-co2/client'
import type { ImpactCo2Slug } from '@nosgestesclimat/core/features/impact-co2/data/slugs'
import { ImpactCo2RequestFailedError } from '@nosgestesclimat/core/features/impact-co2/errors'
import type { FindImpactCo2Values } from '@nosgestesclimat/core/features/simulations/services/get-simulation-footprint-details.service'
import { failure, success } from '@nosgestesclimat/core/lib/result'
import { cacheLife } from 'next/cache'

/**
 * A cached value must be serialisable: a slug → kg CO₂e record is, an Error
 * is not, so the cached body returns the fields to rebuild it with instead.
 */
type CachedImpactCo2Values =
  | { success: true; data: Partial<Record<ImpactCo2Slug, number>> }
  | {
      success: false
      error: { message: string; url?: string; status?: number }
    }

/**
 * Instantiated once at module scope, so the cached body below only calls the
 * resulting reader: a function passed into a `'use cache'` scope is an opaque
 * reference the cached body can't call, so the reader can't be built inside
 * it from an argument.
 */
const fetchManyEcv = createFetchManyEcv({
  apiKey: env.IMPACT_CO2_API_KEY,
})

/**
 * Shared by every visitor: the values carry no data about the current user.
 * Read at most once a day; a failure is cached for minutes only, so while
 * Impact CO₂ is down a results render neither waits for it nor calls it again,
 * and it is read again soon after it is back.
 */
async function findCachedImpactCo2Values(
  slugs: ImpactCo2Slug[]
): Promise<CachedImpactCo2Values> {
  'use cache'

  const result = await fetchManyEcv(slugs)
  if (!result.success) {
    cacheLife('minutes')
    const { message, url, status } = result.error
    return { success: false, error: { message, url, status } }
  }

  cacheLife('days')
  return result
}

/**
 * The Impact CO₂ reader the site injects into core. A cache function can't be
 * injected instead: a function passed into a `'use cache'` scope is an opaque
 * reference the cached body can't call.
 */
export const findImpactCo2Values: FindImpactCo2Values = async (slugs) => {
  try {
    // Sorted, so the same slugs in another order hit the same cache entry.
    const result = await findCachedImpactCo2Values([...slugs].sort())
    return result.success
      ? success(result.data)
      : failure(new ImpactCo2RequestFailedError(result.error))
  } catch (cause) {
    return failure(
      new ImpactCo2RequestFailedError({
        message: 'Impact CO₂ values could not be read',
        cause,
      })
    )
  }
}
