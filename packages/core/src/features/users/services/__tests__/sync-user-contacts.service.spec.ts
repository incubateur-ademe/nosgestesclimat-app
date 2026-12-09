// @TODO: remove with sync-user-contacts.service.ts once the Brevo contacts have
// been updated.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { failure, success } from '../../../../lib/result.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { EmailRequestError } from '../../../emails/errors.ts'
import type { GetProcess, ImportContacts } from '../../../emails/types.ts'
import { mapComputedResultsToContactAttributes } from '../../../simulations/emails/map-computed-results-to-contact-attributes.ts'
import { computedResultsFactory } from '../../../simulations/factories/computed-results.factory.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import { userFactory } from '../../factories/user.factory.ts'
import { createSyncUserContacts } from '../sync-user-contacts.service.ts'

const CREATED_AFTER = new Date('2026-10-09T00:00:00+02:00')
const AFTER = new Date('2026-10-10T00:00:00+02:00')
const BEFORE = new Date('2026-10-08T00:00:00+02:00')

const setup = ({ contactBatchSize }: { contactBatchSize?: number } = {}) => {
  const logger = createTestLogger()
  const importContacts = vi
    .fn<ImportContacts>()
    .mockResolvedValue(success({ processId: 1 }))
  const getProcess = vi
    .fn<GetProcess>()
    .mockResolvedValue(success({ status: 'completed' as const }))
  const syncUserContacts = createSyncUserContacts({
    logger,
    importContacts,
    getProcess,
    listIds: [42],
    createdAfter: CREATED_AFTER,
    contactBatchSize,
  })

  return { logger, importContacts, getProcess, syncUserContacts }
}

describe('syncUserContacts', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('imports only verified accounts created after the cutoff, enriched with their latest completed simulation', async () => {
    const { syncUserContacts, importContacts, getProcess } = setup()
    const user = await userFactory
      .verified()
      .params({ name: 'Alice', createdAt: AFTER })
      .create()
    const computedResults = computedResultsFactory.valid().build()
    const simulation = await simulationFactory
      .params({ userId: user.id, computedResults })
      .completed()
      .create()
    await userFactory.verified().params({ createdAt: BEFORE }).create()
    await userFactory.create()
    await userFactory.verified().erased().params({ createdAt: AFTER }).create()
    await simulationFactory
      .params({ userId: user.id })
      .started()
      .withValidComputedResults()
      .create()

    const result = await syncUserContacts({ dryRun: false })

    expect(result).toEqual({ processed: 1, failed: 0 })
    expect(importContacts).toHaveBeenCalledTimes(1)
    expect(importContacts).toHaveBeenCalledWith({
      contacts: [
        {
          email: user.email,
          attributes: {
            USER_ID: user.id,
            PRENOM: 'Alice',
            LAST_SIMULATION_DATE: simulation.date.toISOString(),
            ...mapComputedResultsToContactAttributes(computedResults, 'fr'),
          },
        },
      ],
      listIds: [42],
    })
    expect(getProcess).toHaveBeenCalledWith({ processId: 1 })
  })

  it('imports an account without a completed simulation with the account attributes only', async () => {
    const { syncUserContacts, importContacts } = setup()
    const user = await userFactory
      .verified()
      .params({ name: null, createdAt: AFTER })
      .create()

    const result = await syncUserContacts({ dryRun: false })

    expect(result).toEqual({ processed: 1, failed: 0 })
    expect(importContacts).toHaveBeenCalledWith({
      contacts: [{ email: user.email, attributes: { USER_ID: user.id } }],
      listIds: [42],
    })
  })

  it('imports nothing on a dry run', async () => {
    const { syncUserContacts, importContacts } = setup()
    await userFactory.verified().params({ createdAt: AFTER }).create()

    const result = await syncUserContacts({ dryRun: true })

    expect(result).toEqual({ processed: 1, failed: 0 })
    expect(importContacts).not.toHaveBeenCalled()
  })

  it('splits contacts into Brevo import batches', async () => {
    const { syncUserContacts, importContacts } = setup({
      contactBatchSize: 1,
    })
    await userFactory.verified().params({ createdAt: AFTER }).create()
    await userFactory.verified().params({ createdAt: AFTER }).create()

    const result = await syncUserContacts({ dryRun: false })

    expect(result).toEqual({ processed: 2, failed: 0 })
    expect(importContacts).toHaveBeenCalledTimes(2)
  })

  it('reports contacts whose import request fails', async () => {
    const { logger, importContacts, syncUserContacts } = setup()
    const error = new EmailRequestError('Brevo unavailable')
    importContacts.mockResolvedValue(failure(error))
    await userFactory.verified().params({ createdAt: AFTER }).create()

    const result = await syncUserContacts({ dryRun: false })

    expect(result).toEqual({ processed: 0, failed: 1 })
    expect(logger.error).toHaveBeenCalledWith(error, { batchSize: 1 })
  })

  it('reports contacts whose import process fails', async () => {
    const { logger, getProcess, syncUserContacts } = setup()
    getProcess.mockResolvedValue(success({ status: 'failed' as const }))
    await userFactory.verified().params({ createdAt: AFTER }).create()

    const result = await syncUserContacts({ dryRun: false })

    expect(result).toEqual({ processed: 0, failed: 1 })
    expect(logger.error).toHaveBeenCalled()
  })
})
