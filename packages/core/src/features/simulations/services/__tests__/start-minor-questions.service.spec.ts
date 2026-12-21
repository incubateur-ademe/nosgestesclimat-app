import { afterEach, describe, expect, it } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import {
  SimulationCompletedError,
  SimulationIncompleteError,
  SimulationNotFoundError,
} from '../../errors/simulations.error.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import { findSimulationById } from '../../repository/simulation.repository.ts'
import { startMinorQuestions } from '../start-minor-questions.service.ts'

describe('startMinorQuestions', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('transitions a major_questions_result_seen simulation to answering_minor_questions and locks its folded steps without altering answers or footprint', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withStatus('major_questions_result_seen')
      .params({
        userId: user.id,
        foldedSteps: ['logement . type', 'transport . voiture . km'],
      })
      .create()

    const result = await startMinorQuestions({
      userId: user.id,
      simulationId: simulation.id,
    })

    expect(result).toEqual({ success: true })
    expect(
      await findSimulationById({ id: simulation.id, userId: user.id })
    ).toEqual({
      ...simulation,
      status: 'answering_minor_questions',
      lockedFoldedSteps: ['logement . type', 'transport . voiture . km'],
      updatedAt: expect.any(Date),
    })
  })

  it('is idempotent when the simulation is already answering minor questions and preserves existing lockedFoldedSteps', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withStatus('answering_minor_questions')
      .params({
        userId: user.id,
        foldedSteps: ['logement . type', 'alimentation . boisson . chaude'],
        lockedFoldedSteps: ['logement . type'],
      })
      .create()

    const result = await startMinorQuestions({
      userId: user.id,
      simulationId: simulation.id,
    })

    expect(result).toEqual({ success: true })
    expect(
      await findSimulationById({ id: simulation.id, userId: user.id })
    ).toEqual(simulation)
  })

  it('refuses a simulation already in full_result_seen and leaves it unchanged', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()

    const result = await startMinorQuestions({
      userId: user.id,
      simulationId: simulation.id,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationCompletedError(),
    })
    expect(
      await findSimulationById({ id: simulation.id, userId: user.id })
    ).toEqual(simulation)
  })

  it.each(['not_started', 'answering_major_questions'] as const)(
    'refuses a simulation whose major questions are incomplete (%s) and leaves it unchanged',
    async (status) => {
      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withStatus(status)
        .params({ userId: user.id })
        .create()

      const result = await startMinorQuestions({
        userId: user.id,
        simulationId: simulation.id,
      })

      expect(result).toEqual({
        success: false,
        error: new SimulationIncompleteError(),
      })
      expect(
        await findSimulationById({ id: simulation.id, userId: user.id })
      ).toEqual(simulation)
    }
  )

  it('fails with simulation_not_found for an unknown simulation', async () => {
    const user = await userFactory.create()
    const unknownId = '00000000-0000-0000-0000-000000000000'

    const result = await startMinorQuestions({
      userId: user.id,
      simulationId: unknownId,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationNotFoundError(unknownId),
    })
  })

  it('fails with simulation_not_found for a simulation owned by another user without altering it', async () => {
    const [user, other] = await Promise.all([
      userFactory.create(),
      userFactory.create(),
    ])
    const simulation = await simulationFactory
      .withStatus('major_questions_result_seen')
      .params({ userId: other.id })
      .create()

    const result = await startMinorQuestions({
      userId: user.id,
      simulationId: simulation.id,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationNotFoundError(simulation.id),
    })
    expect(
      await findSimulationById({ id: simulation.id, userId: other.id })
    ).toEqual(simulation)
  })
})
