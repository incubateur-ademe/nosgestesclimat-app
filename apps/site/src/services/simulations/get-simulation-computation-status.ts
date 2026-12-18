'use server'

import { getUserSession } from '@/services/auth/get-user-session'
import { getSimulationComputationStatus as getSimulationComputationStatusService } from '@nosgestesclimat/core/features/simulation-computation/services/get-simulation-computation-status.service'
import type { SimulationComputationStatus } from '@nosgestesclimat/core/features/simulation-computation/types/computation'
import * as v from 'valibot'

const SimulationIdSchema = v.pipe(v.string(), v.uuid())

export async function getSimulationComputationStatus(
  simulationId: string
): Promise<SimulationComputationStatus | null> {
  const session = await getUserSession()
  if (!session) return null

  const parsed = v.safeParse(SimulationIdSchema, simulationId)
  if (!parsed.success) return null

  return await getSimulationComputationStatusService({
    simulationId: parsed.output,
    userId: session.id,
  })
}
