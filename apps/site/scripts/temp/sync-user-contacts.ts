// @TODO: one-shot backfill. Delete this file, ../observability.ts, the
// syncUserContacts entry in package.json, createSyncUserContacts and its test,
// and findVerifiedUsersBatch once the Brevo contacts have been updated (this
// script run successfully).
import { createBrevoClient } from '@nosgestesclimat/core/features/emails/brevo/client'
import { createSyncUserContacts } from '@nosgestesclimat/core/features/users/services/sync-user-contacts.service'
import { toError } from '@nosgestesclimat/core/lib/to-error'
import { parseArgs } from 'node:util'
import { env } from '../../src/env/server.ts'
import { createLogger } from '../../src/logger/logger.node.ts'
import { captureException, flushObservability } from '../observability.ts'

const logger = createLogger({
  service: 'scripts',
  verbosity: env.NEXT_PUBLIC_LOG_VERBOSITY,
  pretty: env.LOG_PRETTY,
  onCapture: captureException,
}).child({ scope: 'site.scripts.syncUserContacts' })

const brevo = createBrevoClient({
  apiKey: env.BREVO_API_KEY,
  url: env.BREVO_URL,
})

const runBackfill = async ({ dryRun }: { dryRun: boolean }) => {
  if (dryRun) {
    const syncUserContacts = createSyncUserContacts({
      logger,
      importContacts: brevo.importContacts,
      getProcess: brevo.getProcess,
      listIds: [],
    })

    await syncUserContacts({ dryRun: true })
    return
  }

  const folders = await brevo.getFolders()
  if (!folders.success) throw folders.error

  const folder = folders.data[0]
  if (!folder) {
    throw new Error('No Brevo folder available for the temporary list')
  }

  const list = await brevo.createList({
    name: `ngc-backfill-${new Date().toISOString()}`,
    folderId: folder.id,
  })
  if (!list.success) throw list.error

  try {
    const syncUserContacts = createSyncUserContacts({
      logger,
      importContacts: brevo.importContacts,
      getProcess: brevo.getProcess,
      listIds: [list.data.id],
    })

    await syncUserContacts({ dryRun: false })
  } finally {
    const deleted = await brevo.deleteList({ listId: list.data.id })
    if (!deleted.success) {
      logger.error(deleted.error, { listId: list.data.id })
    }
  }
}

const main = async () => {
  try {
    const { values } = parseArgs({
      args: process.argv.slice(2),
      options: { dry: { type: 'boolean', default: false } },
      allowNegative: true,
    })

    await runBackfill({ dryRun: values.dry })

    await flushObservability()
    process.exit(0)
  } catch (error) {
    logger.fatal(toError(error))
    await flushObservability()
    process.exit(1)
  }
}

void main()
