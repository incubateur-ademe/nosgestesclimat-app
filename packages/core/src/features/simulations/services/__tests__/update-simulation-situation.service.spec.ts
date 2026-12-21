import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { afterEach, describe, expect, it } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import {
  parseModel,
  type ModelString,
} from '../../../models/helpers/model-versions.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import {
  SimulationCompletedError,
  SimulationNotFoundError,
} from '../../errors/simulations.error.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import { findSimulationById } from '../../repository/simulation.repository.ts'
import { updateSimulationSituation } from '../update-simulation-situation.service.ts'

describe('updateSimulationSituation', () => {
  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('persists the answered fields and leaves unrelated fields untouched', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_major_questions')
      .params({
        userId: user.id,
        date: new Date('2024-01-01'),
      })
      .create()

    const organisation = await prisma.organisation.create({
      data: { name: 'Test Org', slug: 'test-org' },
    })
    const poll = await prisma.poll.create({
      data: {
        name: 'Test Poll',
        slug: 'test-poll',
        organisationId: organisation.id,
        customAdditionalQuestions: [],
      },
    })
    await prisma.simulationPoll.create({
      data: { pollId: poll.id, simulationId: simulation.id },
    })

    const group = await prisma.group.create({
      data: { name: 'Test Group', emoji: '🌍' },
    })
    await prisma.groupParticipant.create({
      data: { userId: user.id, simulationId: simulation.id, groupId: group.id },
    })

    const result = await updateSimulationSituation({
      userId: user.id,
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({ success: true })

    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })

    expect(updated).toEqual(
      expect.objectContaining({
        situation,
        foldedSteps,
        computedResults: simulation.computedResults,
        date: new Date('2024-01-01'),
      })
    )
    expect(
      await prisma.simulation.findUnique({
        where: { id: simulation.id },
        select: { status: true },
      })
    ).toEqual({ status: 'answering_major_questions' })
  })

  it('leaves the model unchanged when none is supplied', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_major_questions')
      .params({ userId: user.id })
      .create()

    await updateSimulationSituation({
      userId: user.id,
      simulationId: simulation.id,
      ...payload,
    })

    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })

    expect(updated).toEqual(
      expect.objectContaining({ model: simulation.model })
    )
  })

  it('repairs the model when one is supplied', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_major_questions')
      .params({ userId: user.id })
      .create()

    await prisma.simulation.update({
      where: { id: simulation.id },
      data: { model: 'FR-de-1.2.3' },
      select: { id: true },
    })

    const broken = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })
    expect(broken).toBeNull()

    await updateSimulationSituation({
      userId: user.id,
      simulationId: simulation.id,
      ...payload,
      model: 'FR-fr-4.15.0' as ModelString,
    })

    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })

    expect(updated).toEqual(
      expect.objectContaining({ model: parseModel('FR-fr-4.15.0') })
    )
  })

  it('fails with simulation_not_found for an unknown simulation', async () => {
    const user = await userFactory.create()

    const result = await updateSimulationSituation({
      userId: user.id,
      simulationId: '00000000-0000-0000-0000-000000000000',
      ...payload,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationNotFoundError(),
    })
  })

  it('fails with simulation_not_found for a simulation owned by another user', async () => {
    const [user, other] = await Promise.all([
      userFactory.create(),
      userFactory.create(),
    ])
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_major_questions')
      .params({ userId: other.id })
      .create()

    const result = await updateSimulationSituation({
      userId: user.id,
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationNotFoundError(),
    })

    const updated = await findSimulationById({
      id: simulation.id,
      userId: other.id,
    })
    expect(updated).toEqual(
      expect.objectContaining({
        status: 'answering_major_questions',
        situation: {},
      })
    )
  })

  it('refuses to bring a completed simulation back in progress', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()

    const result = await updateSimulationSituation({
      userId: user.id,
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationCompletedError(),
    })

    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })
    expect(updated).toEqual(
      expect.objectContaining({
        status: 'full_result_seen',
        situation: {},
      })
    )
  })

  it('refuses to update a completed simulation even when the payload stays completed', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .params({ userId: user.id })
      .create()

    const result = await updateSimulationSituation({
      userId: user.id,
      simulationId: simulation.id,
      ...payload,
      status: 'full_result_seen',
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationCompletedError(),
    })

    const updated = await findSimulationById({
      id: simulation.id,
      userId: user.id,
    })
    expect(updated).toEqual(expect.objectContaining({ situation: {} }))
  })

  it('refuses to update a simulation in major_questions_result_seen and leaves it unchanged', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('major_questions_result_seen')
      .params({ userId: user.id })
      .create()

    const result = await updateSimulationSituation({
      userId: user.id,
      simulationId: simulation.id,
      ...payload,
    })

    expect(result).toEqual({
      success: false,
      error: new SimulationCompletedError(),
    })
    expect(
      await findSimulationById({ id: simulation.id, userId: user.id })
    ).toEqual(simulation)
  })

  it('persists situation and foldedSteps during answering_minor_questions without altering computedResults', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_minor_questions')
      .params({ userId: user.id })
      .create()

    const result = await updateSimulationSituation({
      userId: user.id,
      simulationId: simulation.id,
      situation,
      foldedSteps,
      status: 'answering_minor_questions',
    })

    expect(result).toEqual({ success: true })
    expect(
      await findSimulationById({ id: simulation.id, userId: user.id })
    ).toEqual({
      ...simulation,
      situation,
      foldedSteps,
      updatedAt: expect.any(Date),
    })
  })

  it.each(['answering_major_questions', 'full_result_seen'] as const)(
    'keeps status at answering_minor_questions even when payload carries %s',
    async (incomingStatus) => {
      const user = await userFactory.create()
      const simulation = await simulationFactory
        .withModelRegion('FR')
        .withStatus('answering_minor_questions')
        .params({ userId: user.id })
        .create()

      const result = await updateSimulationSituation({
        userId: user.id,
        simulationId: simulation.id,
        situation,
        foldedSteps,
        status: incomingStatus,
      })

      expect(result).toEqual({ success: true })
      expect(
        await findSimulationById({ id: simulation.id, userId: user.id })
      ).toMatchObject({
        status: 'answering_minor_questions',
        situation,
        foldedSteps,
      })
    }
  )
})

const situation = {
  'transport . voiture . km': 12000,
} as unknown as Record<DottedName, number>
const foldedSteps = ['transport . voiture . km'] as DottedName[]

const payload = {
  situation,
  foldedSteps,
  status: 'answering_major_questions',
} satisfies Omit<
  Parameters<typeof updateSimulationSituation>[0],
  'simulationId' | 'userId'
>
