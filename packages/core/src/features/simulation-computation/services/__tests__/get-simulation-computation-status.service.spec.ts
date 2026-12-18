import { afterEach, describe, expect, it } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import {
  createSimulationComputation,
  markSimulationComputationCompleted,
  markSimulationComputationFailed,
} from '../../repositories/simulation-computations.repository.ts'
import { getSimulationComputationStatus } from '../get-simulation-computation-status.service.ts'

describe('getSimulationComputationStatus', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns null when the simulation does not exist', async () => {
    const user = await userFactory.verified().create()

    expect(
      await getSimulationComputationStatus({
        simulationId: crypto.randomUUID(),
        userId: user.id,
      })
    ).toBeNull()
  })

  it('returns null when the simulation belongs to another user', async () => {
    const [owner, otherUser] = await Promise.all([
      userFactory.verified().create(),
      userFactory.verified().create(),
    ])
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: owner.id })
      .create()
    await createSimulationComputation(simulation.id)

    expect(
      await getSimulationComputationStatus({
        simulationId: simulation.id,
        userId: otherUser.id,
      })
    ).toBeNull()
  })

  it('returns null when the simulation has no computation row', async () => {
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()

    expect(
      await getSimulationComputationStatus({
        simulationId: simulation.id,
        userId: user.id,
      })
    ).toBeNull()
  })

  it('returns the current status as the computation progresses', async () => {
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()
    await createSimulationComputation(simulation.id)

    expect(
      await getSimulationComputationStatus({
        simulationId: simulation.id,
        userId: user.id,
      })
    ).toBe('pending')

    await markSimulationComputationCompleted(simulation.id)

    expect(
      await getSimulationComputationStatus({
        simulationId: simulation.id,
        userId: user.id,
      })
    ).toBe('completed')
  })

  it('returns failed when the computation failed', async () => {
    const user = await userFactory.verified().create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()
    await createSimulationComputation(simulation.id)
    await markSimulationComputationFailed(simulation.id)

    expect(
      await getSimulationComputationStatus({
        simulationId: simulation.id,
        userId: user.id,
      })
    ).toBe('failed')
  })
})
