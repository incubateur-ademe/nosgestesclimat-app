import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFetchManyCategories } from '../client.ts'
import { ImpactCo2RequestFailedError } from '../errors.ts'

const okResponse = (data: { name: string; slug: string; ecv: number }[]) => ({
  ok: true,
  json: () => Promise.resolve({ data }),
})

const requestedUrls = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls.map(([url]) => String(url))

describe('createFetchManyCategories', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('requests each category containing a slug, once', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await createFetchManyCategories()([
      'voiturethermique',
      'tgv',
      'repasavecduboeuf',
      'avion-pny',
    ])

    expect(requestedUrls(fetchMock).sort()).toEqual([
      'https://impactco2.fr/api/v1/thematiques/ecv/alimentation',
      'https://impactco2.fr/api/v1/thematiques/ecv/caspratiques',
      'https://impactco2.fr/api/v1/thematiques/ecv/transport',
    ])
  })

  it('indexes the requested slugs to their ecv, in kg CO₂e per unit', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(
          url.endsWith('/transport')
            ? okResponse([
                {
                  name: 'Voiture thermique',
                  slug: 'voiturethermique',
                  ecv: 0.218,
                },
                { name: 'TGV', slug: 'tgv', ecv: 0.00293 },
                { name: 'Métro', slug: 'metro', ecv: 0.0044 },
              ])
            : okResponse([
                { name: 'Café', slug: 'cafe', ecv: 0.39 },
                { name: 'Thé', slug: 'the', ecv: 0.04 },
              ])
        )
      )
    )

    const result = await createFetchManyCategories()([
      'voiturethermique',
      'tgv',
      'cafe',
    ])

    expect.assert(result.success)
    expect(result.data).toEqual(
      new Map([
        ['voiturethermique', 0.218],
        ['tgv', 0.00293],
        ['cafe', 0.39],
      ])
    )
  })

  it('returns a failure when a category answers with an error status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(
          url.endsWith('/transport')
            ? okResponse([{ name: 'TGV', slug: 'tgv', ecv: 0.00293 }])
            : { ok: false, status: 503 }
        )
      )
    )

    const result = await createFetchManyCategories()(['tgv', 'cafe'])

    expect.assert(!result.success)
    expect(result.error).toBeInstanceOf(ImpactCo2RequestFailedError)
    expect(result.error).toMatchObject({
      url: 'https://impactco2.fr/api/v1/thematiques/ecv/boisson',
      status: 503,
    })
  })

  it('returns a failure when the request does not go through', async () => {
    const cause = new TypeError('fetch failed')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(cause))

    const result = await createFetchManyCategories()(['tgv'])

    expect.assert(!result.success)
    expect(result.error).toBeInstanceOf(ImpactCo2RequestFailedError)
    expect(result.error.cause).toBe(cause)
  })

  it('returns a failure on an unexpected body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ data: [{ slug: 'tgv', ecv: null }] }),
      })
    )

    const result = await createFetchManyCategories()(['tgv'])

    expect.assert(!result.success)
    expect(result.error).toBeInstanceOf(ImpactCo2RequestFailedError)
  })

  it('sends the API key as a Bearer token when one is configured', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await createFetchManyCategories({ apiKey: 'secret' })(['tgv'])

    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers)).toEqual(
      new Headers({ Authorization: 'Bearer secret' })
    )
  })

  it('sends no Authorization header without an API key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await createFetchManyCategories()(['tgv'])

    expect(
      new Headers(fetchMock.mock.calls[0]?.[1]?.headers).has('Authorization')
    ).toBe(false)
  })
})
