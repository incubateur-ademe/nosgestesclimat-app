import type { Simulation } from '@/helpers/server/model/simulations'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import useAnswerDrafts from '../../../hooks/useAnswerDrafts/useAnswerDrafts'
import useCurrentSimulation from '../../../hooks/useCurrentSimulation/useCurrentSimulation'
import useQuestion from '../../../hooks/useQuestion/useQuestion'
import useRule from '../../../hooks/useRule/useRule'
import useSimulator from '../../../hooks/useSimulator/useSimulator'
import useUser from '../../../hooks/useUser/useUser'
import UserProvider from '../../userProvider/provider'
import EngineProvider from '../provider'

vi.mock('@/services/geolocation/get-geolocation', () => ({
  getGeolocation: () => Promise.resolve({ code: 'FR', name: 'France' }),
}))

const CAR_USER_QUESTION =
  'transport . voiture . utilisateur' satisfies DottedName
/** Both are only asked once `CAR_USER_QUESTION` is answered. */
const CAR_KM_QUESTION = 'transport . voiture . km' satisfies DottedName
const CAR_CONSUMPTION_QUESTION =
  'transport . voiture . thermique . consommation aux 100' satisfies DottedName
const SURFACE_QUESTION = 'logement . surface' satisfies DottedName

const createSimulation = (overrides?: Partial<Simulation>) =>
  ({
    id: 'simulation-id',
    date: new Date(),
    situation: {},
    foldedSteps: [],
    computedResults: { carbone: {}, eau: {} },
    status: 'not_started',
    model: 'FR-fr-9.9.9',
    ...overrides,
  }) as unknown as Simulation

function Probe() {
  const { numericValue } = useRule('bilan')
  const { answerQuestion } = useSimulator()
  const answerCarUser = () =>
    answerQuestion(CAR_USER_QUESTION, {
      kind: 'choices',
      value: 'propriétaire',
    })
  const answerCarKm = () =>
    answerQuestion(CAR_KM_QUESTION, { kind: 'number', value: 60_000 })
  const { value: carConsumption } = useRule(CAR_CONSUMPTION_QUESTION)
  const { situation, foldedSteps } = useCurrentSimulation()

  return (
    <>
      <span data-testid="bilan">{numericValue}</span>
      <span data-testid="car-consumption">{String(carConsumption)}</span>
      <span data-testid="situation">{JSON.stringify(situation)}</span>
      <span data-testid="folded-steps">{JSON.stringify(foldedSteps)}</span>
      <button
        onClick={() => {
          // Both writes come from the same render, as when an answer lands
          // after the next question has rendered.
          answerCarUser()
          answerCarKm()
        }}>
        answer car user and km in one tick
      </button>
      <button onClick={answerCarUser}>answer car user</button>
      <button onClick={answerCarKm}>answer car km</button>
    </>
  )
}

const Tree = ({ rules }: { rules: NGCRules }) => (
  <UserProvider userSession={null} simulation={createSimulation()}>
    <EngineProvider rules={rules}>
      <Probe />
    </EngineProvider>
  </UserProvider>
)

/** An equal but brand new rules object, as the server hands over on a refresh. */
const refreshedRules = () => ({ ...rules }) as unknown as NGCRules

const bilan = () => Number(screen.getByTestId('bilan').textContent)
const carConsumption = () => screen.getByTestId('car-consumption').textContent
const savedSituation = () =>
  JSON.parse(screen.getByTestId('situation').textContent) as Record<
    string,
    unknown
  >
const savedFoldedSteps = () =>
  JSON.parse(screen.getByTestId('folded-steps').textContent) as string[]

describe('EngineProvider', { timeout: 30_000 }, () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('should keep the answers already given when it receives a new rules object holding the same rules', async () => {
    // Given — a running simulation, a couple of questions in
    const { rerender } = render(<Tree rules={rules as unknown as NGCRules} />)
    const initialBilan = bilan()

    await userEvent.click(
      screen.getByRole('button', { name: 'answer car user' })
    )
    await userEvent.click(screen.getByRole('button', { name: 'answer car km' }))
    const answeredBilan = bilan()
    expect(answeredBilan).not.toBe(initialBilan)

    // When — the server re-renders the tree (a `revalidatePath` in a server
    // action refreshes the active route, even one the user is still on)
    rerender(<Tree rules={refreshedRules()} />)

    // Then — the footprint does not fall back to the model defaults
    expect(bilan()).toBeCloseTo(answeredBilan, 5)
  })

  it('should keep a rule depending on a previous answer evaluable when it receives a new rules object', async () => {
    // Given — a rule only applicable once `CAR_USER_QUESTION` is answered
    const { rerender } = render(<Tree rules={rules as unknown as NGCRules} />)
    expect(carConsumption()).toBe('null')

    await userEvent.click(
      screen.getByRole('button', { name: 'answer car user' })
    )
    const answeredCarConsumption = carConsumption()
    expect(answeredCarConsumption).not.toBe('null')

    // When
    rerender(<Tree rules={refreshedRules()} />)

    // Then — its dependency is still answered, so it still evaluates
    expect(carConsumption()).toBe(answeredCarConsumption)
  })

  it('should keep both answers when two are committed before a re-render', async () => {
    render(<Tree rules={rules as unknown as NGCRules} />)

    await userEvent.click(
      screen.getByRole('button', { name: 'answer car user and km in one tick' })
    )

    expect(savedSituation()).toMatchObject({
      [CAR_USER_QUESTION]: "'propriétaire'",
      [CAR_KM_QUESTION]: 60_000,
    })
    expect(savedFoldedSteps()).toEqual([CAR_USER_QUESTION, CAR_KM_QUESTION])
  })

  it('should keep a debounced numeric draft when folding or answering another question before the timer fires', () => {
    vi.useFakeTimers()

    function DraftProbe() {
      const surface = useQuestion(SURFACE_QUESTION)
      const { foldQuestions, answerQuestion } = useSimulator()
      const { situation } = useCurrentSimulation()
      return (
        <>
          <span data-testid="situation">{JSON.stringify(situation)}</span>
          <button
            onClick={() => {
              if (surface.kind === 'number') surface.onChange(85)
            }}>
            type surface
          </button>
          <button onClick={() => foldQuestions([SURFACE_QUESTION])}>
            fold surface
          </button>
          <button
            onClick={() =>
              answerQuestion(CAR_USER_QUESTION, {
                kind: 'choices',
                value: 'propriétaire',
              })
            }>
            answer car user
          </button>
        </>
      )
    }

    render(
      <UserProvider userSession={null} simulation={createSimulation()}>
        <EngineProvider rules={rules as unknown as NGCRules}>
          <DraftProbe />
        </EngineProvider>
      </UserProvider>
    )

    act(() => {
      screen.getByRole('button', { name: 'type surface' }).click()
    })
    act(() => {
      screen.getByRole('button', { name: 'fold surface' }).click()
    })
    act(() => {
      screen.getByRole('button', { name: 'answer car user' }).click()
    })
    act(() => {
      vi.advanceTimersByTime(400)
    })

    expect(savedSituation()).toMatchObject({
      [SURFACE_QUESTION]: 85,
      [CAR_USER_QUESTION]: "'propriétaire'",
    })
  })

  it('should drop a pending numeric draft when a suggestion is applied to the same question', () => {
    vi.useFakeTimers()

    const carSimulation = createSimulation({
      situation: { [CAR_USER_QUESTION]: "'propriétaire'" },
    })

    function SuggestionProbe() {
      const carKm = useQuestion(CAR_KM_QUESTION)
      const { applySuggestion } = useAnswerDrafts()
      const { situation } = useCurrentSimulation()
      return (
        <>
          <span data-testid="situation">{JSON.stringify(situation)}</span>
          <span data-testid="draft-value">
            {carKm.kind === 'number' ? String(carKm.answer) : ''}
          </span>
          <button
            onClick={() => {
              if (carKm.kind === 'number') carKm.onChange(999)
            }}>
            type km
          </button>
          <button
            onClick={() => applySuggestion(CAR_KM_QUESTION, '2000km / an')}>
            apply suggestion
          </button>
        </>
      )
    }

    render(
      <UserProvider userSession={null} simulation={carSimulation}>
        <EngineProvider rules={rules as unknown as NGCRules}>
          <SuggestionProbe />
        </EngineProvider>
      </UserProvider>
    )

    act(() => {
      screen.getByRole('button', { name: 'type km' }).click()
    })
    expect(screen.getByTestId('draft-value').textContent).toBe('999')

    act(() => {
      screen.getByRole('button', { name: 'apply suggestion' }).click()
    })
    expect(screen.getByTestId('draft-value').textContent).toBe('2000')

    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(savedSituation()[CAR_KM_QUESTION]).toBe(2000)
  })

  it('should flush a pending numeric draft when the question unmounts', () => {
    vi.useFakeTimers()

    function SurfaceField() {
      const surface = useQuestion(SURFACE_QUESTION)
      return (
        <button
          onClick={() => {
            if (surface.kind === 'number') surface.onChange(120)
          }}>
          type surface
        </button>
      )
    }

    function UnmountProbe({ showInput }: { showInput: boolean }) {
      const { situation } = useCurrentSimulation()
      return (
        <>
          <span data-testid="situation">{JSON.stringify(situation)}</span>
          {showInput && <SurfaceField />}
        </>
      )
    }

    const initialSimulation = createSimulation()
    const { rerender } = render(
      <UserProvider userSession={null} simulation={initialSimulation}>
        <EngineProvider rules={rules as unknown as NGCRules}>
          <UnmountProbe showInput />
        </EngineProvider>
      </UserProvider>
    )

    act(() => {
      screen.getByRole('button', { name: 'type surface' }).click()
    })
    expect(savedSituation()[SURFACE_QUESTION]).toBeUndefined()

    rerender(
      <UserProvider userSession={null} simulation={initialSimulation}>
        <EngineProvider rules={rules as unknown as NGCRules}>
          <UnmountProbe showInput={false} />
        </EngineProvider>
      </UserProvider>
    )

    expect(savedSituation()[SURFACE_QUESTION]).toBe(120)
  })

  it('should drop pending drafts synchronously when switching to another simulation', () => {
    vi.useFakeTimers()

    function SwitchProbe() {
      const surface = useQuestion(SURFACE_QUESTION)
      const { setSimulation } = useUser()
      return (
        <>
          <span data-testid="surface-answer">
            {surface.kind === 'number' ? String(surface.answer) : ''}
          </span>
          <button
            onClick={() => {
              if (surface.kind === 'number') surface.onChange(99)
            }}>
            type surface
          </button>
          <button
            onClick={() =>
              setSimulation(createSimulation({ id: 'simulation-id-2' }))
            }>
            switch simulation
          </button>
        </>
      )
    }

    render(
      <UserProvider userSession={null} simulation={createSimulation()}>
        <EngineProvider rules={rules as unknown as NGCRules}>
          <SwitchProbe />
        </EngineProvider>
      </UserProvider>
    )

    act(() => {
      screen.getByRole('button', { name: 'type surface' }).click()
    })
    expect(screen.getByTestId('surface-answer').textContent).toBe('99')

    act(() => {
      screen.getByRole('button', { name: 'switch simulation' }).click()
    })
    expect(screen.getByTestId('surface-answer').textContent).toBe('undefined')
  })

  it('should not recreate simulator or rerender simulator consumers when staging a draft', () => {
    vi.useFakeTimers()

    const renderCount = vi.fn()
    const seenSimulators = new Set<unknown>()

    function SimulatorConsumer() {
      const simulator = useSimulator()
      renderCount()
      seenSimulators.add(simulator)
      return <span data-testid="bilan">{simulator.getNumericValue('bilan')}</span>
    }

    function DraftInput() {
      const surface = useQuestion(SURFACE_QUESTION)
      return (
        <button
          onClick={() => {
            if (surface.kind === 'number') surface.onChange(85)
          }}>
          type surface
        </button>
      )
    }

    render(
      <UserProvider userSession={null} simulation={createSimulation()}>
        <EngineProvider rules={rules as unknown as NGCRules}>
          <SimulatorConsumer />
          <DraftInput />
        </EngineProvider>
      </UserProvider>
    )

    expect(renderCount).toHaveBeenCalledTimes(1)
    expect(seenSimulators.size).toBe(1)

    act(() => {
      screen.getByRole('button', { name: 'type surface' }).click()
    })

    expect(renderCount).toHaveBeenCalledTimes(1)
    expect(seenSimulators.size).toBe(1)

    act(() => {
      vi.advanceTimersByTime(400)
    })

    expect(renderCount).toHaveBeenCalledTimes(2)
    expect(seenSimulators.size).toBe(2)
  })
})
