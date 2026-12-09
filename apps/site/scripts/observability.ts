// @TODO: remove with temp/sync-user-contacts.ts once the Brevo contacts have
// been updated.
import { wireProcessObservability } from '../src/observability/process.ts'

export const { captureException, flushObservability } =
  wireProcessObservability('scripts')
