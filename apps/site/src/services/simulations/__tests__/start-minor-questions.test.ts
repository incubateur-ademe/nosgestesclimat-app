import { END_PAGE_PATH, SIMULATOR_PATH } from '@/constants/urls/paths'
import { getUserSession } from '@/services/auth/get-user-session'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { startMinorQuestions } from '../start-minor-questions'

const serviceMock = vi.hoisted(() => ({
  startMinorQuestions: vi.fn(),
}))

const nextMock = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
}))

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulations/services/start-minor-questions.service',
  () => ({
    startMinorQuestions: serviceMock.startMinorQuestions,
  })
)

vi.mock('next/cache', () => ({
  revalidatePath: nextMock.revalidatePath,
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

describe('startMinorQuestions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    serviceMock.startMinorQuestions.mockResolvedValue({ success: true })
  })

  it('calls unauthorized when there is no session', async () => {
    vi.mocked(getUserSession).mockResolvedValue(null)

    await expect(
      startMinorQuestions({ simulationId: randomUUID() })
    ).rejects.toThrow('UNAUTHORIZED')
    expect(serviceMock.startMinorQuestions).not.toHaveBeenCalled()
    expect(nextMock.revalidatePath).not.toHaveBeenCalled()
  })

  it('rejects a malformed simulation id without reaching the core service', async () => {
    vi.mocked(getUserSession).mockResolvedValue(aSession())

    const result = await startMinorQuestions({ simulationId: 'not-a-uuid' })

    expect(result).toMatchObject({
      success: false,
      error: { code: 'invalid_payload' },
    })
    expect(serviceMock.startMinorQuestions).not.toHaveBeenCalled()
    expect(nextMock.revalidatePath).not.toHaveBeenCalled()
  })

  it('transitions the simulation, revalidates /fin, and redirects to the simulator', async () => {
    const session = aSession()
    const simulationId = randomUUID()
    vi.mocked(getUserSession).mockResolvedValue(session)

    await expect(startMinorQuestions({ simulationId })).rejects.toThrow(
      `REDIRECT:${SIMULATOR_PATH}`
    )

    expect(serviceMock.startMinorQuestions).toHaveBeenCalledWith({
      userId: session.id,
      simulationId,
    })
    expect(nextMock.revalidatePath).toHaveBeenCalledWith(
      END_PAGE_PATH,
      'layout'
    )
  })

  it('returns core failures without redirecting or revalidating', async () => {
    vi.mocked(getUserSession).mockResolvedValue(aSession())
    const failure = {
      success: false,
      error: { code: 'simulation_completed' },
    }
    serviceMock.startMinorQuestions.mockResolvedValue(failure)

    const result = await startMinorQuestions({ simulationId: randomUUID() })

    expect(result).toEqual(failure)
    expect(nextMock.revalidatePath).not.toHaveBeenCalled()
  })
})

const aSession = () => ({
  id: randomUUID(),
  email: 'alice@example.com',
  isAuth: true as const,
})
