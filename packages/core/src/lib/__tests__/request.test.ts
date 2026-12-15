import { afterEach, describe, expect, it, vi } from 'vitest'
import { RequestFailedError, request } from '../request.ts'

const URL = 'https://api.test/resource'

const response = (status: number, body = '') => new Response(body, { status })

const options = { timeout: 1_000, retries: 1 }

describe('request', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('succeeds with the body of an ok response, parsed as JSON', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(response(200, '{"hello":"world"}'))
    vi.stubGlobal('fetch', fetchMock)

    const result = await request(URL, options)

    expect.assert(result.success)
    expect(result.data).toEqual({ status: 200, body: { hello: 'world' } })
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('succeeds with an undefined body when the response has none', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null)))

    const result = await request(URL, options)

    expect.assert(result.success)
    expect(result.data.body).toBeUndefined()
  })

  it('fails when an ok response is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(200, 'hello')))

    const result = await request(URL, options)

    expect.assert(!result.success)
    expect(result.error).toMatchObject({
      reason: 'invalid_body',
      status: 200,
      body: 'hello',
    })
  })

  it('sends a body as JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(200))
    vi.stubGlobal('fetch', fetchMock)

    await request(URL, {
      ...options,
      method: 'POST',
      headers: { 'api-key': 'secret' },
      body: { hello: 'world' },
    })

    const [, init] = fetchMock.mock.calls[0] ?? []
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe('{"hello":"world"}')
    expect(new Headers(init?.headers)).toEqual(
      new Headers({ 'api-key': 'secret', 'content-type': 'application/json' })
    )
  })

  it('retries a server error', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response(503))
      .mockResolvedValue(response(200))
    vi.stubGlobal('fetch', fetchMock)

    const result = await request(URL, options)

    expect.assert(result.success)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('retries a network failure', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValue(response(200))
    vi.stubGlobal('fetch', fetchMock)

    const result = await request(URL, options)

    expect.assert(result.success)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not retry a client error, and reports its status and body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(400, 'bad request'))
    vi.stubGlobal('fetch', fetchMock)

    const result = await request(URL, options)

    expect.assert(!result.success)
    expect(result.error).toBeInstanceOf(RequestFailedError)
    expect(result.error).toMatchObject({
      reason: 'error_status',
      url: URL,
      status: 400,
      body: 'bad request',
    })
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('reports what fetch threw once the retries are spent', async () => {
    const cause = new TypeError('fetch failed')
    const fetchMock = vi.fn().mockRejectedValue(cause)
    vi.stubGlobal('fetch', fetchMock)

    const result = await request(URL, options)

    expect.assert(!result.success)
    expect(result.error.reason).toBe('unreachable')
    expect(result.error.cause).toBe(cause)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('hands back a tolerated error status as a success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(response(404, '{"code":"not_found"}'))
    )

    const result = await request(URL, { ...options, tolerateStatuses: [404] })

    expect.assert(result.success)
    expect(result.data).toEqual({ status: 404, body: { code: 'not_found' } })
  })
})
