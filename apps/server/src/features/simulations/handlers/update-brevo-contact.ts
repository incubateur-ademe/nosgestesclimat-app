import { isSimulationCompleted } from '@nosgestesclimat/core/features/simulations/helpers/simulation-guards'
import type { ComputedResults } from '@nosgestesclimat/core/features/simulations/validators/computed-results.schema'
import {
  addOrUpdateContactAfterIncompleteSimulationCreated,
  addOrUpdateContactAfterSimulationCreated,
} from '../../../adapters/brevo/client.ts'
import type { Handler } from '../../../core/event-bus/handler.ts'
import type { SimulationUpsertedEvent } from '../events/SimulationUpserted.event.ts'

export const updateBrevoContact: Handler<SimulationUpsertedEvent> = async ({
  attributes,
  attributes: {
    simulation: { status, computedResults, date: lastSimulationDate },
    user: { id: userId, email, name },
    newsletters,
    locale,
  },
}) => {
  if (!email) {
    return
  }

  if (isSimulationCompleted({ status })) {
    let subscribeToGroupNewsletter = false
    if (attributes.group) {
      const { administrator } = attributes
      subscribeToGroupNewsletter = userId !== administrator.id
    }

    return addOrUpdateContactAfterSimulationCreated({
      name,
      email,
      userId,
      newsletters,
      computedResults: computedResults as ComputedResults,
      lastSimulationDate,
      subscribeToGroupNewsletter,
      locale,
    })
  } else if (!attributes.group) {
    return addOrUpdateContactAfterIncompleteSimulationCreated({
      name,
      email,
      userId,
    })
  }
}
