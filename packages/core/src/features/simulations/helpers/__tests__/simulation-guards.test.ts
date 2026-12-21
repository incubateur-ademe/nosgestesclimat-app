import { describe, expect, it } from 'vitest'
import type { SimulationStatus } from '../../validators/simulation.schema.ts'
import {
  canRefineSimulation,
  isSimulationCompleted,
  isSimulationEditable,
} from '../simulation-guards.ts'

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

describe('isSimulationEditable', () => {
  it.each([
    ['not_started'],
    ['answering_major_questions'],
    ['answering_minor_questions'],
  ] as const)('allows saving answers in %s', (status) => {
    expect(isSimulationEditable({ status })).toBe(true)
  })

  it.each([['major_questions_result_seen'], ['full_result_seen']] as const)(
    'forbids saving answers in %s',
    (status) => {
      expect(isSimulationEditable({ status })).toBe(false)
    }
  )
})

describe('canRefineSimulation', () => {
  it.each([
    ['major_questions_result_seen'],
    ['answering_minor_questions'],
  ] as const)('allows refining in %s', (status) => {
    expect(canRefineSimulation({ status })).toBe(true)
  })

  it.each([
    ['not_started'],
    ['answering_major_questions'],
    ['full_result_seen'],
  ] as const)('forbids refining in %s', (status) => {
    expect(canRefineSimulation({ status })).toBe(false)
  })
})
