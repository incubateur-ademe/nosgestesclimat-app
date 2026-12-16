import { request, type JsonResponse } from '../../../lib/request.ts'
import { failure, type Result } from '../../../lib/result.ts'
import { EmailRequestError } from '../errors.ts'
import type { BrevoConfig, BrevoRequestOptions } from './types.ts'

const DEFAULT_TIMEOUT = 5_000
const DEFAULT_RETRIES = 2
const RETRY_DELAY = 200

export const createBrevoRequest =
  ({ url, apiKey }: BrevoConfig) =>
  async (
    path: string,
    {
      method = 'GET',
      body,
      timeout = DEFAULT_TIMEOUT,
      retries = DEFAULT_RETRIES,
      tolerateStatuses = [],
    }: BrevoRequestOptions = {}
  ): Promise<Result<JsonResponse, EmailRequestError>> => {
    const result = await request(`${url.replace(/\/$/, '')}${path}`, {
      method,
      headers: { 'api-key': apiKey },
      body,
      timeout,
      retries,
      retryDelay: RETRY_DELAY,
      tolerateStatuses,
    })

    if (result.success) {
      return result
    }

    const { reason, status, body: responseBody, cause } = result.error

    switch (reason) {
      case 'unreachable':
        return failure(
          new EmailRequestError(`Brevo request to ${path} failed`, { cause })
        )
      case 'error_status':
        return failure(
          new EmailRequestError(
            `Brevo request to ${path} failed with status ${status}`,
            { cause: { path, status, body: responseBody } }
          )
        )
      case 'invalid_body':
        return failure(
          new EmailRequestError(`Brevo answered ${path} with invalid JSON`, {
            cause,
          })
        )
      default:
        reason satisfies never
        return failure(
          new EmailRequestError(`Brevo request to ${path} failed`, {
            cause: result.error,
          })
        )
    }
  }
