import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import useAnswerDraft from '@/hooks/simulation/useAnswerDraft'
import useQuestion from '@/hooks/simulation/useQuestion'
import FormFlowProvider from '@/providers/form/FormFlowProvider'
import SimulatorProvider, { useRule, useSimulator } from '../SimulatorProvider'

const CAR_USER_QUESTION =
  'transport . voiture . utilisateur' satisfies DottedName
/** Both are only asked once `CAR_USER_QUESTION` is answered. */
const CAR_KM_QUESTION = 'transport . voiture . km' satisfies DottedName
const CAR_CONSUMPTION_QUESTION =
  'transport . voiture . thermique . consommation aux 100' satisfies DottedName
const SURFACE_QUESTION = 'logement . surface' satisfies DottedName

function Probe() {
  const { answerQuestion, getNumericValue, situation, foldedSteps, status } =
    useSimulator()
  const numericValue = getNumericValue('bilan')
  const answerCarUser = () =>
    answerQuestion(CAR_USER_QUESTION, {
      kind: 'choices',
      value: 'propriétaire',
    })
  const answerCarKm = () =>
    answerQuestion(CAR_KM_QUESTION, { kind: 'number', value: 60_000 })
  const { value: carConsumption } = useQuestion(CAR_CONSUMPTION_QUESTION)

  return (
    <>
      <span data-testid="bilan">{numericValue}</span>
      <span data-testid="car-consumption">{String(carConsumption)}</span>
      <span data-testid="situation">{JSON.stringify(situation)}</span>
      <span data-testid="folded-steps">{JSON.stringify(foldedSteps)}</span>
      <span data-testid="status">{status}</span>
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
  <SimulatorProvider rules={rules}>
    <Probe />
  </SimulatorProvider>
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

describe('SimulatorProvider', { timeout: 30_000 }, () => {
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
    expect(screen.getByTestId('status').textContent).toBe(
      'answering_major_questions'
    )
  })

  it('should flush a pending numeric draft when the question unmounts', () => {
    vi.useFakeTimers()

    function SurfaceField() {
      const surface = useAnswerDraft(SURFACE_QUESTION)
      return (
        <button
          onClick={() => {
            if (surface?.kind === 'number') surface.onChange(120)
          }}>
          type surface
        </button>
      )
    }

    function UnmountProbe({ showInput }: { showInput: boolean }) {
      const { situation } = useSimulator()
      return (
        <>
          <span data-testid="situation">{JSON.stringify(situation)}</span>
          {showInput && <SurfaceField />}
        </>
      )
    }

    const { rerender } = render(
      <SimulatorProvider rules={rules as unknown as NGCRules}>
        <FormFlowProvider>
          <UnmountProbe showInput />
        </FormFlowProvider>
      </SimulatorProvider>
    )

    act(() => {
      screen.getByRole('button', { name: 'type surface' }).click()
    })
    expect(savedSituation()[SURFACE_QUESTION]).toBeUndefined()

    rerender(
      <SimulatorProvider rules={rules as unknown as NGCRules}>
        <FormFlowProvider>
          <UnmountProbe showInput={false} />
        </FormFlowProvider>
      </SimulatorProvider>
    )

    expect(savedSituation()[SURFACE_QUESTION]).toBe(120)
  })

  it('should not recreate simulator or rerender simulator consumers when staging a draft', () => {
    vi.useFakeTimers()

    const renderCount = vi.fn()
    const seenSimulators = new Set<unknown>()

    function SimulatorConsumer() {
      const simulator = useSimulator()
      renderCount()
      seenSimulators.add(simulator)
      return (
        <span data-testid="bilan">{simulator.getNumericValue('bilan')}</span>
      )
    }

    function DraftInput() {
      const surface = useAnswerDraft(SURFACE_QUESTION)
      return (
        <button
          onClick={() => {
            if (surface?.kind === 'number') surface.onChange(85)
          }}>
          type surface
        </button>
      )
    }

    render(
      <SimulatorProvider rules={rules as unknown as NGCRules}>
        <FormFlowProvider>
          <SimulatorConsumer />
          <DraftInput />
        </FormFlowProvider>
      </SimulatorProvider>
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

  it('should not rerender useRule consumers when simulation state changes', () => {
    const renderCount = vi.fn()

    function RuleConsumer() {
      const { title } = useRule(SURFACE_QUESTION)
      renderCount()
      return <span data-testid="rule-title">{title}</span>
    }

    function Writer() {
      const { answerQuestion } = useSimulator()
      return (
        <button
          onClick={() =>
            answerQuestion(SURFACE_QUESTION, { kind: 'number', value: 120 })
          }>
          answer surface
        </button>
      )
    }

    render(
      <SimulatorProvider rules={rules as unknown as NGCRules}>
        <RuleConsumer />
        <Writer />
      </SimulatorProvider>
    )

    expect(renderCount).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('rule-title').textContent).toBeTruthy()

    act(() => {
      screen.getByRole('button', { name: 'answer surface' }).click()
    })

    expect(renderCount).toHaveBeenCalledTimes(1)
  })
})
