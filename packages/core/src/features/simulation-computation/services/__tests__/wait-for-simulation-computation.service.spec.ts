import { afterEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import {
  createSimulationComputation,
  markSimulationComputationCompleted,
  markSimulationComputationFailed,
} from '../../repositories/simulation-computations.repository.ts'
import { createWaitForSimulationComputation } from '../wait-for-simulation-computation.service.ts'

describe('waitForSimulationComputation', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns immediately without sleeping when no computation exists', async () => {
    const sleep = vi.fn((_ms: number) => Promise.resolve())
    const logger = createTestLogger()
    const wait = createWaitForSimulationComputation({ logger, sleep })
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()

    await wait(simulation.id)

    expect(sleep).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it.each(['completed', 'failed'] as const)(
    'returns immediately without sleeping when computation is already %s',
    async (status) => {
      const sleep = vi.fn((_ms: number) => Promise.resolve())
      const logger = createTestLogger()
      const wait = createWaitForSimulationComputation({ logger, sleep })
      const user = await userFactory.verified().create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()
      await createSimulationComputation(simulation.id)
      if (status === 'completed') {
        await markSimulationComputationCompleted(simulation.id)
      } else {
        await markSimulationComputationFailed(simulation.id)
      }

      await wait(simulation.id)

      expect(sleep).not.toHaveBeenCalled()
      expect(logger.warn).not.toHaveBeenCalled()
    }
  )

  it('polls on the 1s / 500ms x4 / 1s x2 schedule, then warns and returns after the 5s cap while pending', async () => {
    const sleep = vi.fn((_ms: number) => Promise.resolve())
    const logger = createTestLogger()
    const wait = createWaitForSimulationComputation({ logger, sleep })
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()
    await createSimulationComputation(simulation.id)

    await wait(simulation.id)

    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([
      1000, 500, 500, 500, 500, 1000, 1000,
    ])
    expect(logger.warn).toHaveBeenCalledWith(
      'Simulation computation unfinished after the 5s wait',
      { simulationId: simulation.id, status: 'pending' }
    )
  })

  it('reports the last seen status when the computation is still processing after the 5s cap', async () => {
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()
    await createSimulationComputation(simulation.id)
    const sleep = vi.fn(async (_ms: number) => {
      await prisma.simulationComputation.update({
        where: { simulationId: simulation.id },
        data: { status: 'processing', startedAt: new Date() },
      })
    })
    const logger = createTestLogger()
    const wait = createWaitForSimulationComputation({ logger, sleep })

    await wait(simulation.id)

    expect(logger.warn).toHaveBeenCalledWith(
      'Simulation computation unfinished after the 5s wait',
      { simulationId: simulation.id, status: 'processing' }
    )
  })

  it('stops waiting as soon as the computation is completed', async () => {
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()
    await createSimulationComputation(simulation.id)
    let sleeps = 0
    const sleep = vi.fn(async (_ms: number) => {
      sleeps += 1
      if (sleeps === 3) await markSimulationComputationCompleted(simulation.id)
    })
    const logger = createTestLogger()
    const wait = createWaitForSimulationComputation({ logger, sleep })

    await wait(simulation.id)

    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([1000, 500, 500])
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('stops waiting as soon as the computation has failed', async () => {
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()
    await createSimulationComputation(simulation.id)
    const sleep = vi.fn(async (_ms: number) => {
      await markSimulationComputationFailed(simulation.id)
    })
    const logger = createTestLogger()
    const wait = createWaitForSimulationComputation({ logger, sleep })

    await wait(simulation.id)

    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([1000])
    expect(logger.warn).not.toHaveBeenCalled()
  })
})
