// @TODO: one-shot backfill service. Remove this file and its test once the
// Brevo contacts have been updated (temp/sync-user-contacts.ts run
// successfully).
import { toError } from '../../../lib/to-error.ts'
import { Attributes } from '../../emails/email.constant.ts'
import type {
  GetProcess,
  ImportContact,
  ImportContacts,
} from '../../emails/types.ts'
import type { Logger } from '../../logger/index.ts'
import { mapComputedResultsToContactAttributes } from '../../simulations/emails/map-computed-results-to-contact-attributes.ts'
import { getLastCompletedSimulation } from '../../simulations/services/get-last-completed-simulation.service.ts'
import { findVerifiedUsersBatch } from '../repositories/users.repository.ts'

const USER_PAGE_SIZE = 100
const CONTACT_BATCH_SIZE = 500
const IMPORT_POLL_INTERVAL_MS = 2_000
const IMPORT_POLL_MAX_ATTEMPTS = 300

/** Accounts created before this date were already synced by the server login. */
const USERS_CREATED_AFTER = new Date('2026-10-09T00:00:00+02:00')

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

interface SyncUserContactsDependencies {
  logger: Logger
  importContacts: ImportContacts
  getProcess: GetProcess
  listIds: number[]
  createdAfter?: Date
  contactBatchSize?: number
}

/** Pushes every active verified account created after the login migration to
 * Brevo, enriched with its latest completed simulation when it has one.
 * Idempotent and re-runnable. */
export const createSyncUserContacts = ({
  logger,
  importContacts,
  getProcess,
  listIds,
  createdAfter = USERS_CREATED_AFTER,
  contactBatchSize = CONTACT_BATCH_SIZE,
}: SyncUserContactsDependencies) =>
  logger.withSpan(
    'core.service.syncUserContacts',
    async ({ dryRun, logger }: { dryRun: boolean; logger: Logger }) => {
      let cursor: string | undefined
      let processed = 0
      let failed = 0
      let contacts: ImportContact[] = []

      const flush = async () => {
        if (contacts.length === 0) return

        const batch = contacts
        contacts = []

        const imported = await importContacts({ contacts: batch, listIds })
        if (!imported.success) {
          failed += batch.length
          logger.error(imported.error, { batchSize: batch.length })
          return
        }

        const completed = await waitForImportProcess({
          processId: imported.data.processId,
          logger,
          getProcess,
        })

        if (completed) {
          processed += batch.length
        } else {
          failed += batch.length
        }
      }

      for (;;) {
        const users = await findVerifiedUsersBatch({
          cursor,
          take: USER_PAGE_SIZE,
          createdAfter,
        })
        if (users.length === 0) break

        for (const user of users) {
          cursor = user.id

          const email = user.verifiedUsers[0]?.email
          if (!email) continue

          try {
            const simulation = await getLastCompletedSimulation({
              userId: user.id,
            })

            if (dryRun) {
              processed++
              continue
            }

            contacts.push({
              email,
              attributes: {
                [Attributes.USER_ID]: user.id,
                ...(user.name ? { [Attributes.PRENOM]: user.name } : {}),
                ...(simulation
                  ? {
                      [Attributes.LAST_SIMULATION_DATE]:
                        simulation.date.toISOString(),
                      ...mapComputedResultsToContactAttributes(
                        simulation.computedResults,
                        simulation.model.locale
                      ),
                    }
                  : {}),
              },
            })

            if (contacts.length >= contactBatchSize) {
              await flush()
            }
          } catch (error) {
            failed++
            logger.error(toError(error), { userId: user.id })
          }
        }
      }

      if (!dryRun) {
        await flush()
      }

      logger.info('User contacts sync finished', { dryRun, processed, failed })

      return { processed, failed }
    }
  )

const waitForImportProcess = async ({
  processId,
  logger,
  getProcess,
}: {
  processId: number
  logger: Logger
  getProcess: GetProcess
}) => {
  for (let attempt = 0; attempt < IMPORT_POLL_MAX_ATTEMPTS; attempt++) {
    const result = await getProcess({ processId })

    if (!result.success) {
      logger.error(result.error, { processId })
      return false
    }

    const { status, info } = result.data

    if (status === 'completed') {
      logger.info('Brevo import completed', { processId, info })
      return true
    }

    if (status === 'failed' || status === 'cancelled') {
      logger.error(new Error(`Brevo import ${status}`), { processId, info })
      return false
    }

    await delay(IMPORT_POLL_INTERVAL_MS)
  }

  logger.error(new Error('Brevo import timed out'), { processId })
  return false
}
