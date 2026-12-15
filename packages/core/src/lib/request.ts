import { ErrorWithCode } from './errors.ts'
import { failure, success, type Result } from './result.ts'

export type RequestOptions = Readonly<{
  method?: 'GET' | 'POST' | 'PUT'
  headers?: Readonly<Record<string, string>>
  /** Sent as JSON. */
  body?: unknown
  /** Per attempt, body read included: each retry gets a fresh timeout. */
  timeout: number
  /** Extra attempts after a network failure, a timeout or a server error. */
  retries: number
  /** Wait between two attempts. */
  retryDelay?: number
  /** Error statuses handed back as a success, for the caller to read. */
  tolerateStatuses?: readonly number[]
}>

/** A response read to its end: its body parsed as JSON. */
export type JsonResponse = Readonly<{
  status: number
  /** `undefined` when the response has no body, as a 204 does. */
  body: unknown
}>

/**
 * Why a request got no usable answer:
 * - `unreachable`: no answer at all (a network failure or a timeout), `cause`
 *   holds what was thrown.
 * - `error_status`: an error status, `status` and `body` hold the answer.
 * - `invalid_body`: a success whose body is not JSON, `cause` holds the parse
 *   error.
 */
export type RequestFailureReason =
  'unreachable' | 'error_status' | 'invalid_body'

export class RequestFailedError extends ErrorWithCode<'request_failed'> {
  public readonly reason: RequestFailureReason
  public readonly url: string
  public readonly status?: number
  /** The raw response body, when the server answered. */
  public readonly body?: string

  constructor(params: {
    reason: RequestFailureReason
    url: string
    status?: number
    body?: string
    cause?: unknown
  }) {
    const { reason, url, status, body, cause } = params
    super('request_failed', `Request to ${url} failed: ${reason}`)
    this.reason = reason
    this.url = url
    if (status !== undefined) {
      this.status = status
    }
    if (body !== undefined) {
      this.body = body
    }
    if (cause !== undefined) {
      this.cause = cause
    }
  }
}

const wait = (delay: number) =>
  new Promise((resolve) => setTimeout(resolve, delay))

// A request is only worth replaying when it never got a verdict: a network
// failure, a timeout, or a server error. Anything else would fail the same way.
const isRetryableStatus = (status: number) => status >= 500 && status <= 599

const isRetryableError = (error: unknown) =>
  error instanceof TypeError ||
  (error instanceof Error &&
    (error.name === 'TimeoutError' || error.name === 'AbortError'))

/**
 * `fetch`, retried on network failures, timeouts and server errors. Always
 * reads the body to its end, which releases the connection, and succeeds with
 * it parsed as JSON when the response is ok or its status is tolerated.
 */
export const request = async (
  url: string,
  {
    method = 'GET',
    headers = {},
    body,
    timeout,
    retries,
    retryDelay = 0,
    tolerateStatuses = [],
  }: RequestOptions
): Promise<Result<JsonResponse, RequestFailedError>> => {
  for (let attempt = 0; ; attempt++) {
    let response: Response
    let text: string

    try {
      response = await fetch(url, {
        method,
        headers:
          body === undefined
            ? headers
            : { ...headers, 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeout),
      })
      text = await response.text()
    } catch (error) {
      if (attempt < retries && isRetryableError(error)) {
        await wait(retryDelay)
        continue
      }

      return failure(
        new RequestFailedError({ reason: 'unreachable', url, cause: error })
      )
    }

    const { status } = response

    if (!response.ok && !tolerateStatuses.includes(status)) {
      if (attempt < retries && isRetryableStatus(status)) {
        await wait(retryDelay)
        continue
      }

      return failure(
        new RequestFailedError({
          reason: 'error_status',
          url,
          status,
          body: text,
        })
      )
    }

    try {
      return success({
        status,
        body: text === '' ? undefined : (JSON.parse(text) as unknown),
      })
    } catch (error) {
      return failure(
        new RequestFailedError({
          reason: 'invalid_body',
          url,
          status,
          body: text,
          cause: error,
        })
      )
    }
  }
}
