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

/** kg CO₂e per unit (km, meal, item…) of each slug. */
export type ImpactCo2Values = Map<ImpactCo2Slug, number>

/**
 * Reads Impact CO₂ values for slugs. Injected into the services that need
 * them, so the site can cache {@link createFetchManyCategories} around it.
 */
export type FindImpactCo2Values = (
  slugs: readonly ImpactCo2Slug[]
) => Promise<Result<ImpactCo2Values, ImpactCo2RequestFailedError>>

const CategoryResponseSchema = v.object({
  data: v.array(v.object({ slug: v.string(), ecv: v.number() })),
})

/** The `data` of a category response: one ecv (kg CO₂e per unit) per slug. */
type CategoryEcvEntries = v.InferOutput<typeof CategoryResponseSchema>['data']

/** Injected into every reader below by currying. */
type ImpactCo2Deps = { apiKey?: string }

/**
 * Calls `GET /thematiques/ecv/{category}` for one category and returns its ecv
 * values, one per slug. (`thematiques/ecv` is the API's own French path.)
 * Without an `apiKey`, the API still answers, with a warning that anonymous
 * access may be cut.
 */
export const createFetchCategory =
  ({ apiKey }: ImpactCo2Deps = {}) =>
  async (
    category: ImpactCo2Category
  ): Promise<Result<CategoryEcvEntries, ImpactCo2RequestFailedError>> => {
    const url = `${API_URL}/thematiques/ecv/${category}`
    let response: Response
    try {
      response = await fetch(url, {
        headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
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
export const createFetchManyCategories = ({ apiKey }: ImpactCo2Deps = {}) => {
  const fetchCategory = createFetchCategory({ apiKey })
  return async (
    slugs: readonly ImpactCo2Slug[]
  ): Promise<Result<ImpactCo2Values, ImpactCo2RequestFailedError>> => {
    const categories = new Set(slugs.map((slug) => CATEGORY_BY_SLUG[slug]))
    const results = await Promise.all(
      [...categories].map((category) => fetchCategory(category))
    )

    const ecvBySlug = new Map<string, number>()
    for (const result of results) {
      if (!result.success) return result
      for (const { slug, ecv } of result.data) ecvBySlug.set(slug, ecv)
    }
    return success(
      new Map(
        slugs.flatMap((slug) => {
          const ecv = ecvBySlug.get(slug)
          return ecv === undefined ? [] : [[slug, ecv] as const]
        })
      )
    )
  }
}
