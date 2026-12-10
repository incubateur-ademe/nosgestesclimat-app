import { mswServer } from '@/__tests__/server'
import { ImpactCo2RequestFailedError } from '@nosgestesclimat/core/features/impact-co2/errors'
import { http, HttpResponse } from 'msw'
import { cacheLife } from 'next/cache'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findImpactCo2Values } from '../find-impact-co2-values'

vi.mock('next/cache', () => ({ cacheLife: vi.fn() }))

vi.mock('@/env/server', () => ({ env: { IMPACT_CO2_API_KEY: undefined } }))

const TRANSPORT_URL = 'https://impactco2.fr/api/v1/thematiques/ecv/transport'

describe('findImpactCo2Values', () => {
  beforeEach(() => {
    vi.mocked(cacheLife).mockClear()
  })

  it('reads the values and caches them for days', async () => {
    mswServer.use(
      http.get(TRANSPORT_URL, () =>
        HttpResponse.json({
          data: [{ name: 'TGV', slug: 'tgv', ecv: 0.00293 }],
        })
      )
    )

    const result = await findImpactCo2Values(['tgv'])

    expect(result).toEqual({
      success: true,
      data: new Map([['tgv', 0.00293]]),
    })
    expect(cacheLife).toHaveBeenCalledExactlyOnceWith('days')
  })

  it('fails while Impact CO₂ is down, and caches the failure for minutes only so it is not called on every render', async () => {
    mswServer.use(
      http.get(TRANSPORT_URL, () => new HttpResponse(null, { status: 503 }))
    )

    const result = await findImpactCo2Values(['tgv'])

    expect(result.success).toBe(false)
    expect(!result.success && result.error).toBeInstanceOf(
      ImpactCo2RequestFailedError
    )
    expect(!result.success && result.error).toMatchObject({
      url: TRANSPORT_URL,
      status: 503,
    })
    expect(cacheLife).toHaveBeenCalledExactlyOnceWith('minutes')
  })
})
