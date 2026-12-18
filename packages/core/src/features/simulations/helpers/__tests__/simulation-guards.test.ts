import { describe, expect, it } from 'vitest'
import type { SimulationStatus } from '../../validators/simulation.schema.ts'
import { isSimulationCompleted } from '../simulation-guards.ts'

const completion = (status: SimulationStatus) =>
  isSimulationCompleted({ status })

describe('isSimulationCompleted', () => {
  it.each([
    ['major_questions_result_seen'],
    ['answering_minor_questions'],
    ['full_result_seen'],
  ] as const)('is completed once a footprint exists (%s)', (status) => {
    expect(completion(status)).toBe(true)
  })

  it.each([['not_started'], ['answering_major_questions']] as const)(
    'is not completed while the test is being answered (%s)',
    (status) => {
      expect(completion(status)).toBe(false)
    }
  )
})
