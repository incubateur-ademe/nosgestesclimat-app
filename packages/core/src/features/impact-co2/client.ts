import * as v from 'valibot'
import { failure, success, type Result } from '../../lib/result.ts'
import {
  CATEGORY_BY_SLUG,
  type ImpactCo2Category,
  type ImpactCo2Slug,
} from './data/slugs.ts'
import { ImpactCo2RequestFailedError } from './errors.ts'

const API_URL = 'https://impactco2.fr/api/v1'
/**
 * Per category request. They run in parallel, so a slow API delays a results
 * render by this much at most.
 */
const REQUEST_TIMEOUT_MS = 2_500
/** Extra attempts after a request throws or answers with an error status. */
const REQUEST_RETRIES = 1

const CategoryResponseSchema = v.object({
  data: v.array(v.object({ slug: v.string(), ecv: v.number() })),
})

/** The `data` of a category response: one ecv (kg CO₂e per unit) per slug. */
type CategoryEcvEntries = v.InferOutput<typeof CategoryResponseSchema>['data']

/** Injected into every reader below by currying. */
type ImpactCo2Deps = { apiKey?: string }

/**
 * Calls `GET /thematiques/ecv/{category}` for one category and returns its ecv
 * values, one per slug, retrying once on failure. (`thematiques/ecv` is the
 * API's own French path.) Without an `apiKey`, the API still answers, with a
 * warning that anonymous access may be cut.
 */
export const createFetchCategory =
  ({ apiKey }: ImpactCo2Deps = {}) =>
  async (
    category: ImpactCo2Category
  ): Promise<Result<CategoryEcvEntries, ImpactCo2RequestFailedError>> => {
    const url = `${API_URL}/thematiques/ecv/${category}`
    let response: Response
    try {
      response = await fetchWithRetry(url, {
        headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
        timeoutMs: REQUEST_TIMEOUT_MS,
        retries: REQUEST_RETRIES,
      })
    } catch (cause) {
      return failure(
        new ImpactCo2RequestFailedError({
          message: 'Impact CO₂ request did not go through',
          url,
          cause,
        })
      )
    }

    if (!response.ok) {
      return failure(
        new ImpactCo2RequestFailedError({
          message: `Impact CO₂ request failed with status ${response.status}`,
          url,
          status: response.status,
        })
      )
    }

    try {
      const body = v.parse(CategoryResponseSchema, await response.json())
      return success(body.data)
    } catch (cause) {
      return failure(
        new ImpactCo2RequestFailedError({
          message: 'Impact CO₂ answered with an unexpected body',
          url,
          cause,
        })
      )
    }
  }

/**
 * Calls `GET /thematiques/ecv/{category}` once per category holding one of
 * `slugs`, in parallel, and fails if one of them does.
 */
export const createFetchManyEcv = ({ apiKey }: ImpactCo2Deps = {}) => {
  const fetchCategory = createFetchCategory({ apiKey })
  return async <RequestedSlug extends ImpactCo2Slug>(
    slugs: readonly RequestedSlug[]
  ): Promise<
    Result<Partial<Record<RequestedSlug, number>>, ImpactCo2RequestFailedError>
  > => {
    const categories = [...new Set(slugs.map((slug) => CATEGORY_BY_SLUG[slug]))]
    const results = await Promise.all(
      categories.map(
        async (category) => [category, await fetchCategory(category)] as const
      )
    )

    const ecvsByCategory = new Map<ImpactCo2Category, CategoryEcvEntries>()
    for (const [category, result] of results) {
      if (!result.success) return result
      ecvsByCategory.set(category, result.data)
    }
    const ecvBySlug: Partial<Record<RequestedSlug, number>> = {}
    for (const slug of slugs) {
      const ecv = ecvsByCategory
        .get(CATEGORY_BY_SLUG[slug])
        ?.find((entry) => entry.slug === slug)?.ecv
      if (ecv !== undefined) ecvBySlug[slug] = ecv
    }
    return success(ecvBySlug)
  }
}

/**
 * `fetch`, tried again up to `retries` more times while it throws or answers
 * with an error status. Each attempt gets its own `timeoutMs`. Resolves with
 * the last response, ok or not, and throws the last error if the final attempt
 * threw.
 */
const fetchWithRetry = async (
  url: string,
  {
    retries,
    timeoutMs,
    ...init
  }: Omit<RequestInit, 'signal'> & { retries: number; timeoutMs: number }
): Promise<Response> => {
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (response.ok || retries === 0) return response
  } catch (error) {
    if (retries === 0) throw error
  }
  return fetchWithRetry(url, { ...init, retries: retries - 1, timeoutMs })
}
