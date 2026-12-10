import * as v from 'valibot'
import { failure, success, type Result } from '../../lib/result.ts'
import { ImpactCo2RequestFailedError } from './errors.ts'

const API_URL = 'https://impactco2.fr/api/v1'
const REQUEST_TIMEOUT_MS = 5_000

/**
 * The Impact CO₂ thematique holding each slug the footprint source catalogue
 * uses: the API serves values per thematique only.
 */
const THEMATIQUE_BY_SLUG = {
  // transport
  voiturethermique: 'transport',
  voitureelectrique: 'transport',
  scooter: 'transport',
  veloelectrique: 'transport',
  metro: 'transport',
  tgv: 'transport',
  // caspratiques
  'tgv-paris-marseille': 'caspratiques',
  'tgv-paris-berlin': 'caspratiques',
  'avion-pny': 'caspratiques',
  maisonneuve: 'caspratiques',
  francais: 'caspratiques',
  'terre-voiture': 'caspratiques',
  hotel: 'caspratiques',
  camping: 'caspratiques',
  // alimentation
  repasavecduboeuf: 'alimentation',
  repasavecdupoulet: 'alimentation',
  repasvegetarien: 'alimentation',
  repasvegetalien: 'alimentation',
  saumon: 'alimentation',
  sardines: 'alimentation',
  tofu: 'alimentation',
  // others
  cafe: 'boisson',
  chauffagegaz: 'chauffage',
  pompeachaleur: 'chauffage',
  chauffageelectrique: 'chauffage',
  jeans: 'habillement',
  tshirtencoton: 'habillement',
  canapeconvertible: 'mobilier',
  smartphone: 'numerique',
  television: 'numerique',
  streamingvideo: 'usagenumerique',
} as const

export type ImpactCo2Slug = keyof typeof THEMATIQUE_BY_SLUG

/** kg CO₂e per unit (km, meal, item…) of each slug. */
export type ImpactCo2Values = Map<ImpactCo2Slug, number>

/**
 * Reads Impact CO₂ values for slugs. Injected into the services that need
 * them, so the site can cache {@link fetchImpactCo2Values} around it.
 */
export type FindImpactCo2Values = (
  slugs: readonly ImpactCo2Slug[]
) => Promise<Result<ImpactCo2Values, ImpactCo2RequestFailedError>>

const ThematiqueResponseSchema = v.object({
  data: v.array(v.object({ slug: v.string(), ecv: v.number() })),
})

/**
 * Calls `GET /thematiques/ecv/{thematique}` once per thematique holding one of
 * `slugs`, and fails as soon as one of them does. Without an `apiKey`, the API
 * still answers, with a warning that anonymous access may be cut.
 */
export async function fetchImpactCo2Values(
  slugs: readonly ImpactCo2Slug[],
  { apiKey }: { apiKey?: string }
): Promise<Result<ImpactCo2Values, ImpactCo2RequestFailedError>> {
  const thematiques = new Set(slugs.map((slug) => THEMATIQUE_BY_SLUG[slug]))
  const results = await Promise.all(
    [...thematiques].map((thematique) =>
      fetchThematique(thematique, { apiKey })
    )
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

type Thematique = (typeof THEMATIQUE_BY_SLUG)[ImpactCo2Slug]

async function fetchThematique(
  thematique: Thematique,
  { apiKey }: { apiKey?: string }
): Promise<
  Result<
    v.InferOutput<typeof ThematiqueResponseSchema>['data'],
    ImpactCo2RequestFailedError
  >
> {
  const url = `${API_URL}/thematiques/ecv/${thematique}`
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
    const body = v.parse(ThematiqueResponseSchema, await response.json())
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
