import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFetchCategory, createFetchManyEcv } from '../client.ts'
import { ImpactCo2RequestFailedError } from '../errors.ts'

const okResponse = (data: { name: string; slug: string; ecv: number }[]) => ({
  ok: true,
  status: 200,
  text: () => Promise.resolve(JSON.stringify({ data })),
})

const errorResponse = (status: number) => ({
  ok: false,
  status,
  text: () => Promise.resolve(''),
})

const requestedUrls = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls.map(([url]) => String(url))

describe('createFetchManyEcv', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('requests each category containing a slug, once', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await createFetchManyEcv()([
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

  it('returns the ecv of each requested slug, keyed by slug, in kg CO₂e per unit', async () => {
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

    const result = await createFetchManyEcv()([
      'voiturethermique',
      'tgv',
      'cafe',
    ])

    expect.assert(result.success)
    expect(result.data).toEqual({
      voiturethermique: 0.218,
      tgv: 0.00293,
      cafe: 0.39,
    })
  })

  it('leaves out a requested slug the API does not answer', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          okResponse([{ name: 'TGV', slug: 'tgv', ecv: 0.00293 }])
        )
    )

    const result = await createFetchManyEcv()(['tgv', 'metro'])

    expect.assert(result.success)
    expect(result.data).toEqual({ tgv: 0.00293 })
  })

  it('returns a failure when a category answers with an error status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(
          url.endsWith('/transport')
            ? okResponse([{ name: 'TGV', slug: 'tgv', ecv: 0.00293 }])
            : errorResponse(503)
        )
      )
    )

    const result = await createFetchManyEcv()(['tgv', 'cafe'])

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

    const result = await createFetchManyEcv()(['tgv'])

    expect.assert(!result.success)
    expect(result.error).toBeInstanceOf(ImpactCo2RequestFailedError)
    expect(result.error.cause).toBe(cause)
  })

  it('returns a failure on an unexpected body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: () =>
          Promise.resolve(
            JSON.stringify({ data: [{ slug: 'tgv', ecv: null }] })
          ),
      })
    )

    const result = await createFetchManyEcv()(['tgv'])

    expect.assert(!result.success)
    expect(result.error).toBeInstanceOf(ImpactCo2RequestFailedError)
  })

  it('sends the API key as a Bearer token when one is configured', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await createFetchManyEcv({ apiKey: 'secret' })(['tgv'])

    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers)).toEqual(
      new Headers({ Authorization: 'Bearer secret' })
    )
  })

  it('sends no Authorization header without an API key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await createFetchManyEcv()(['tgv'])

    expect(
      new Headers(fetchMock.mock.calls[0]?.[1]?.headers).has('Authorization')
    ).toBe(false)
  })
})

describe('createFetchCategory', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('retries once when the first attempt fails', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValue(
        okResponse([{ name: 'TGV', slug: 'tgv', ecv: 0.00293 }])
      )
    vi.stubGlobal('fetch', fetchMock)

    const result = await createFetchCategory()('transport')

    expect.assert(result.success)
    expect(result.data).toEqual([{ slug: 'tgv', ecv: 0.00293 }])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('fails after one retry when the retry fails too', async () => {
    const fetchMock = vi.fn().mockResolvedValue(errorResponse(503))
    vi.stubGlobal('fetch', fetchMock)

    const result = await createFetchCategory()('transport')

    expect.assert(!result.success)
    expect(result.error).toBeInstanceOf(ImpactCo2RequestFailedError)
    expect(result.error).toMatchObject({ status: 503 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not retry when the first attempt succeeds', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    const result = await createFetchCategory()('transport')

    expect.assert(result.success)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
