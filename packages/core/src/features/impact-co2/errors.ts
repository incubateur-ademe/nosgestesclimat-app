import { DomainError } from '../../lib/errors.ts'

export class ImpactCo2RequestFailedError extends DomainError<'impact_co2_request_failed'> {
  public readonly url?: string
  public readonly status?: number

  constructor(params: {
    message: string
    url?: string
    status?: number
    cause?: unknown
  }) {
    const { message, url, status, cause } = params
    super('impact_co2_request_failed', message)
    if (url !== undefined) {
      this.url = url
    }
    if (status !== undefined) {
      this.status = status
    }
    if (cause !== undefined) {
      this.cause = cause
    }
  }
}
