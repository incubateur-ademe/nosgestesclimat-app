import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { Situation } from 'publicodes'
import { isCuid } from '../../../lib/cuid.ts'
import type { Result } from '../../../lib/result.ts'
import { failure, success } from '../../../lib/result.ts'
import type { Transaction } from '../../../lib/transaction.ts'
import { prisma } from '../../../prisma/client.ts'
import type { Prisma } from '../../../prisma/generated/client.ts'
import { isPrismaErrorNotFound } from '../../../prisma/utils.ts'
import type { ModelString } from '../../models/helpers/model-versions.ts'
import { serializeModel } from '../../models/helpers/model-versions.ts'
import type { Model } from '../../models/types/model.ts'
import { SimulationNotFoundError } from '../errors/simulations.error.ts'
import { type NewSimulation } from '../helpers/new-simulation.ts'
import { COMPLETED_SIMULATION_STATUSES } from '../helpers/simulation-guards.ts'
import type { Simulation } from '../types/simulation.ts'
import type { ComputedResults } from '../validators/computed-results.schema.ts'
import type { SimulationStatus } from '../validators/simulation.schema.ts'
import { mapSimulation } from './simulation.mapper.ts'

const simulationSelect = {
  id: true,
  date: true,
  model: true,
  status: true,
  situation: true,
  foldedSteps: true,
  lockedFoldedSteps: true,
  computedResults: true,
  createdAt: true,
  updatedAt: true,
  userId: true,
} as const

/**
 * Inserts a simulation. The caller supplies every field, including the
 * pristine defaults a new simulation is born with; the repository only
 * persists what it receives.
 */
export const createSimulation = async (
  {
    id,
    userId,
    model,
    date,
    status,
    situation,
    foldedSteps,
    computedResults,
  }: NewSimulation,
  tx: Transaction = prisma
): Promise<void> => {
  await tx.simulation.create({
    data: {
      id,
      userId,
      model: serializeModel(model),
      date,
      status,
      situation: situation as unknown as Prisma.InputJsonValue,
      foldedSteps: foldedSteps as unknown as Prisma.InputJsonValue[],
      computedResults: computedResults as unknown as Prisma.InputJsonValue,
    },
    // `select` is narrowed to the id to reduce data transfer because Prisma
    // always returns a row: nothing here reads it.
    select: { id: true },
  })
}

/**
 * Inserts multiple simulations in a single query. Each caller-supplied field
 * is persisted as-is; the repository only serializes the model. When `model`
 * is omitted the database default applies. Rows whose `id` already exists are
 * silently skipped so partial re-imports do not fail the whole batch.
 */
export const createManySimulations = async (
  simulations: (Omit<NewSimulation, 'model'> & { model?: Model })[],
  tx: Transaction = prisma
): Promise<void> => {
  if (simulations.length === 0) return

  await tx.simulation.createMany({
    data: simulations.map(({ model, ...rest }) => ({
      ...rest,
      ...(model ? { model: serializeModel(model) } : {}),
      situation: rest.situation as unknown as Prisma.InputJsonValue,
      foldedSteps: rest.foldedSteps as unknown as Prisma.InputJsonValue[],
      computedResults: rest.computedResults as unknown as Prisma.InputJsonValue,
    })),
    skipDuplicates: true,
  })
}

export const findLatestSimulation = async ({
  userId,
}: {
  userId: string
}): Promise<Simulation | null> => {
  const row = await prisma.simulation.findFirst({
    where: { userId },
    orderBy: { date: 'desc' },
    select: simulationSelect,
  })

  return row ? mapSimulation(row) : null
}

export const findLatestPollSimulation = async ({
  userId,
  pollIdOrSlug,
}: {
  userId: string
  pollIdOrSlug: string
}): Promise<Simulation | null> => {
  const row = await prisma.simulation.findFirst({
    where: {
      userId,
      polls: {
        some: {
          poll: isCuid(pollIdOrSlug)
            ? { id: pollIdOrSlug }
            : { slug: pollIdOrSlug },
        },
      },
    },
    orderBy: { date: 'desc' },
    select: simulationSelect,
  })

  return row ? mapSimulation(row) : null
}

export const findLatestCompletedSimulation = async ({
  userId,
}: {
  userId: string
}): Promise<Simulation | null> => {
  const row = await prisma.simulation.findFirst({
    where: { userId, status: { in: [...COMPLETED_SIMULATION_STATUSES] } },
    orderBy: { date: 'desc' },
    select: simulationSelect,
  })

  return row ? mapSimulation(row) : null
}

export const findLatestCompletedPollSimulation = async ({
  userId,
  pollIdOrSlug,
}: {
  userId: string
  pollIdOrSlug: string
}): Promise<Simulation | null> => {
  const row = await prisma.simulation.findFirst({
    where: {
      userId,
      status: { in: [...COMPLETED_SIMULATION_STATUSES] },
      polls: {
        some: {
          poll: isCuid(pollIdOrSlug)
            ? { id: pollIdOrSlug }
            : { slug: pollIdOrSlug },
        },
      },
    },
    orderBy: { date: 'desc' },
    select: simulationSelect,
  })

  return row ? mapSimulation(row) : null
}

export const findCompletedSimulations = async ({
  userId,
  limit,
}: {
  userId: string
  limit?: number
}): Promise<Simulation[]> => {
  const rows = await prisma.simulation.findMany({
    where: { userId, status: { in: [...COMPLETED_SIMULATION_STATUSES] } },
    orderBy: { date: 'desc' },
    take: limit,
    select: simulationSelect,
  })

  return rows
    .map(mapSimulation)
    .filter((simulation): simulation is Simulation => simulation !== null)
}

export const findSimulationById = async ({
  id,
  userId,
}: {
  id: string
  userId: string
}): Promise<Simulation | null> => {
  const row = await prisma.simulation.findFirst({
    where: { id, userId },
    select: simulationSelect,
  })

  return row ? mapSimulation(row) : null
}

export const updateSimulation = async (
  {
    id,
    userId,
    situation,
    foldedSteps,
    status,
    computedResults,
    model,
  }: {
    id: string
    userId: string
    situation: Situation<DottedName>
    foldedSteps: DottedName[]
    status: SimulationStatus
    computedResults?: ComputedResults
    model?: ModelString
  },
  tx: Transaction = prisma
): Promise<Result<void, SimulationNotFoundError>> => {
  try {
    await tx.simulation.update({
      // `userId` stays in the `where` so that ownership is enforced atomically at write time rather than by a preceding read.
      where: { id, userId },
      data: {
        situation: situation as unknown as Prisma.InputJsonValue,
        foldedSteps: foldedSteps as unknown as Prisma.InputJsonValue[],
        status,
        ...(computedResults !== undefined
          ? {
              computedResults:
                computedResults as unknown as Prisma.InputJsonValue,
            }
          : {}),
        ...(model ? { model } : {}),
      },
      // `select` is narrowed to the id to reduce data transfer because Prisma
      // always returns a row: nothing here reads it.
      select: { id: true },
    })

    return success()
  } catch (error) {
    if (isPrismaErrorNotFound(error)) {
      return failure(new SimulationNotFoundError())
    }
    throw error
  }
}

export const updateSimulationStatus = async (
  {
    id,
    userId,
    status,
    lockedFoldedSteps,
  }: {
    id: string
    userId: string
    status: SimulationStatus
    lockedFoldedSteps?: DottedName[]
  },
  tx: Transaction = prisma
): Promise<Result<void, SimulationNotFoundError>> => {
  try {
    await tx.simulation.update({
      where: { id, userId },
      data: {
        status,
        ...(lockedFoldedSteps !== undefined ? { lockedFoldedSteps } : {}),
      },
      select: { id: true },
    })

    return success()
  } catch (error) {
    if (isPrismaErrorNotFound(error)) {
      return failure(new SimulationNotFoundError())
    }
    throw error
  }
}
