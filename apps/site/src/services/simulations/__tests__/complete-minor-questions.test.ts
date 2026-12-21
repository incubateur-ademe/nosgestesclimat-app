import {
  END_PAGE_PATH,
  GROUP_RESULTS_ROUTE_PATTERN,
} from '@/constants/urls/paths'
import { getUserSession } from '@/services/auth/get-user-session'
import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { completeMinorQuestions } from '../complete-minor-questions'
import type { CompleteMinorQuestionsPayload } from '../complete-minor-questions-payload.schema'
import { toSimulationDto } from '../simulation.dto'

const serviceMock = vi.hoisted(() => ({
  completeMinorQuestions: vi.fn(),
  waitForSimulationComputation: vi.fn(),
}))

const nextMock = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  after: vi.fn(),
}))

vi.mock('@/adapters/brevoClient', () => ({
  addOrUpdateContact: vi.fn(),
}))

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulations/services/complete-minor-questions.service',
  () => ({
    createCompleteMinorQuestions: vi.fn(
      () => serviceMock.completeMinorQuestions
    ),
  })
)

vi.mock('../wait-for-simulation-computation', () => ({
  waitForSimulationComputation: serviceMock.waitForSimulationComputation,
}))

vi.mock('next/cache', () => ({
  revalidatePath: nextMock.revalidatePath,
}))

vi.mock('next/server', () => ({
  after: nextMock.after,
}))

vi.mock('next/headers', () => ({
  headers: () =>
    Promise.resolve(
      new Map([
        ['x-region', JSON.stringify({ current: 'FR', initial: 'FR' })],
        ['x-next-i18n-router-locale', 'fr'],
      ])
    ),
  cookies: () => Promise.resolve(new Map()),
}))

vi.mock('next/navigation', () => ({
  unstable_rethrow: vi.fn(),
  unauthorized: () => {
    throw new Error('UNAUTHORIZED')
  },
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`)
  },
}))

describe('completeMinorQuestions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    serviceMock.completeMinorQuestions.mockResolvedValue({
      success: true,
      data: { groups: [], polls: [] },
    })
    serviceMock.waitForSimulationComputation.mockResolvedValue(undefined)
  })

  it('calls unauthorized when there is no session', async () => {
    vi.mocked(getUserSession).mockResolvedValue(null)

    await expect(completeMinorQuestions(aPayload())).rejects.toThrow(
      'UNAUTHORIZED'
    )
    expect(serviceMock.completeMinorQuestions).not.toHaveBeenCalled()
    expect(serviceMock.waitForSimulationComputation).not.toHaveBeenCalled()
  })

  it.each([
    'not_started',
    'answering_major_questions',
    'major_questions_result_seen',
    'answering_minor_questions',
  ] as const)(
    'rejects any status other than full_result_seen (%s)',
    async (status) => {
      vi.mocked(getUserSession).mockResolvedValue(aSession())

      const result = await completeMinorQuestions(aPayload({ status }))

      expect(result).toMatchObject({
        success: false,
        error: { code: 'invalid_payload' },
      })
      expect(serviceMock.completeMinorQuestions).not.toHaveBeenCalled()
    }
  )

  it('completes minor questions, waits for computation, revalidates /fin and groups, and redirects directly to /fin', async () => {
    const session = aSession()
    vi.mocked(getUserSession).mockResolvedValue(session)
    serviceMock.completeMinorQuestions.mockResolvedValue({
      success: true,
      data: { groups: [{ id: 'g1' }], polls: [] },
    })
    const payload = aPayload()

    await expect(completeMinorQuestions(payload)).rejects.toThrow(
      `REDIRECT:${END_PAGE_PATH}`
    )

    expect(serviceMock.completeMinorQuestions).toHaveBeenCalledWith({
      userSession: session,
      simulationId: payload.id,
      model: payload.model,
      status: 'full_result_seen',
      situation: payload.situation,
      foldedSteps: payload.foldedSteps,
      computedResults: payload.computedResults,
      locale: 'fr',
    })
    expect(serviceMock.waitForSimulationComputation).toHaveBeenCalledWith(
      payload.id
    )
    expect(nextMock.revalidatePath).toHaveBeenCalledWith(
      END_PAGE_PATH,
      'layout'
    )
    expect(nextMock.revalidatePath).toHaveBeenCalledWith(
      GROUP_RESULTS_ROUTE_PATTERN,
      'page'
    )
  })

  it('returns core failures without waiting, revalidating, or redirecting', async () => {
    vi.mocked(getUserSession).mockResolvedValue(aSession())
    const failure = {
      success: false,
      error: { code: 'simulation_completed' },
    }
    serviceMock.completeMinorQuestions.mockResolvedValue(failure)

    const result = await completeMinorQuestions(aPayload())

    expect(result).toEqual(failure)
    expect(serviceMock.waitForSimulationComputation).not.toHaveBeenCalled()
    expect(nextMock.revalidatePath).not.toHaveBeenCalled()
  })
})

const aSession = () => ({
  id: randomUUID(),
  email: 'alice@example.com',
  isAuth: true as const,
})

const aPayload = (
  overrides: Partial<CompleteMinorQuestionsPayload> = {}
): CompleteMinorQuestionsPayload => {
  const dto = toSimulationDto(
    simulationFactory.withStatus('full_result_seen').build()
  )
  return {
    id: dto.id,
    model: dto.model,
    status: 'full_result_seen',
    situation: dto.situation as CompleteMinorQuestionsPayload['situation'],
    foldedSteps: dto.foldedSteps,
    computedResults: dto.computedResults,
    ...overrides,
  }
}
