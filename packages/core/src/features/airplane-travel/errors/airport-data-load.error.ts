import { DomainError } from '../../../lib/errors.ts'

export class AirportDataLoadError extends DomainError<'airport_data_load_error'> {
  constructor(cause?: unknown) {
    super('airport_data_load_error', 'Unable to load airport data')
    if (cause !== undefined) {
      this.cause = cause
    }
  }
}
