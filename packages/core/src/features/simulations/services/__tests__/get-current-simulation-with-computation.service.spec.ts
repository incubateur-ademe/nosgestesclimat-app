import { afterEach, describe, expect, it } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import {
  createSimulationComputation,
  markSimulationComputationCompleted,
  markSimulationComputationFailed,
} from '../../../simulation-computation/repositories/simulation-computations.repository.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import { getCurrentSimulationWithComputation } from '../get-current-simulation-with-computation.service.ts'

describe('getCurrentSimulationWithComputation', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns null when the user has no simulation', async () => {
    const user = await userFactory.verified().create()

    expect(
      await getCurrentSimulationWithComputation({ userId: user.id })
    ).toBeNull()
  })

  it('returns computationStatus null when the latest simulation is not completed', async () => {
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('answering_major_questions')
      .params({ userId: user.id })
      .create()

    expect(
      await getCurrentSimulationWithComputation({ userId: user.id })
    ).toEqual({
      simulation: expect.objectContaining({ id: simulation.id }),
      computationStatus: null,
    })
  })

  it('returns computationStatus null when the completed simulation has no computation row', async () => {
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()

    expect(
      await getCurrentSimulationWithComputation({ userId: user.id })
    ).toEqual({
      simulation: expect.objectContaining({ id: simulation.id }),
      computationStatus: null,
    })
  })

  it.each(['pending', 'processing', 'completed', 'failed'] as const)(
    'returns computationStatus %s for a completed simulation',
    async (status) => {
      const user = await userFactory.verified().create()
      const simulation = await simulationFactory
        .withStatus('full_result_seen')
        .params({ userId: user.id })
        .create()
      await createSimulationComputation(simulation.id)
      if (status === 'processing') {
        await prisma.simulationComputation.update({
          where: { simulationId: simulation.id },
          data: { status: 'processing', startedAt: new Date() },
        })
      } else if (status === 'completed') {
        await markSimulationComputationCompleted(simulation.id)
      } else if (status === 'failed') {
        await markSimulationComputationFailed(simulation.id)
      }

      expect(
        await getCurrentSimulationWithComputation({ userId: user.id })
      ).toEqual({
        simulation: expect.objectContaining({ id: simulation.id }),
        computationStatus: status,
      })
    }
  )
})
