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

  it('transitions a major_questions_result_seen simulation to answering_minor_questions without touching computedResults', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withStatus('major_questions_result_seen')
      .params({ userId: user.id })
      .create()

    const result = await startMinorQuestions({
      userId: user.id,
      simulationId: simulation.id,
    })

    expect(result).toEqual({ success: true })
    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })
    expect(updated).toMatchObject({
      status: 'answering_minor_questions',
      computedResults: simulation.computedResults,
    })
  })

  it('is idempotent when the simulation is already in answering_minor_questions', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withStatus('answering_minor_questions')
      .params({ userId: user.id })
      .create()

    const result = await startMinorQuestions({
      userId: user.id,
      simulationId: simulation.id,
    })

    expect(result).toEqual({ success: true })
  })

  it('refuses a simulation that already reached full_result_seen', async () => {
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
  })

  it.each(['not_started', 'answering_major_questions'] as const)(
    'refuses a simulation whose major questions are not completed (%s)',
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
    }
  )

  it('fails with simulation_not_found when the simulation does not exist or belongs to another user', async () => {
    const [user, other] = await Promise.all([
      userFactory.create(),
      userFactory.create(),
    ])
    const simulation = await simulationFactory
      .withStatus('major_questions_result_seen')
      .params({ userId: other.id })
      .create()

    expect(
      await startMinorQuestions({
        userId: user.id,
        simulationId: simulation.id,
      })
    ).toEqual({
      success: false,
      error: new SimulationNotFoundError(simulation.id),
    })

    expect(
      await startMinorQuestions({
        userId: user.id,
        simulationId: '00000000-0000-0000-0000-000000000000',
      })
    ).toEqual({
      success: false,
      error: new SimulationNotFoundError(
        '00000000-0000-0000-0000-000000000000'
      ),
    })
  })
})
