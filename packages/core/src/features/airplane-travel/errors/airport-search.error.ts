import { DomainError } from '../../../lib/errors.ts'

export class AirportSearchError extends DomainError<'airport_search_error'> {
  constructor(cause?: unknown) {
    super('airport_search_error', 'Unable to search airports')
    if (cause !== undefined) {
      this.cause = cause
    }
  }
}
