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
import {
  getLatestSimulationComputation,
  getSimulationComputationStatus,
} from '../get-simulation-computation-status.service.ts'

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

describe('getLatestSimulationComputation', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns undefined when the user has no completed simulation', async () => {
    const user = await userFactory.verified().create()
    await simulationFactory
      .withStatus('answering_major_questions')
      .params({ userId: user.id })
      .create()

    expect(
      await getLatestSimulationComputation({ userId: user.id })
    ).toBeUndefined()
  })

  it('returns the latest completed simulation id and its computation status', async () => {
    const user = await userFactory.verified().create()
    const older = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id, createdAt: new Date('2026-01-01T00:00:00Z') })
      .create()
    await createSimulationComputation(older.id)
    await markSimulationComputationCompleted(older.id)

    const latest = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id, createdAt: new Date('2026-02-01T00:00:00Z') })
      .create()
    await createSimulationComputation(latest.id)

    expect(await getLatestSimulationComputation({ userId: user.id })).toEqual({
      simulationId: latest.id,
      computationStatus: 'pending',
    })
  })
})
