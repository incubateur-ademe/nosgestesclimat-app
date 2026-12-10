import type { Simulation } from '@/helpers/server/model/simulations'
import logger from '@/logger/logger.browser'
import {
  useAnswerDrafts,
  useFormFlow,
  useOptionalFormFlow,
  useSimulator,
} from '@/publicodes-state'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json'
import { createModel, createSimulator } from '@nosgestesclimat/simulator'
import { act, render, screen } from '@testing-library/react'
import { useSearchParams } from 'next/navigation'
import { useEffect, useSyncExternalStore } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EngineProvider from '../../engineProvider/provider'
import UserProvider from '../../userProvider/provider'
import FormFlowProvider from '../provider'

vi.mock('@/services/geolocation/get-geolocation', () => ({
  getGeolocation: () => Promise.resolve({ code: 'FR', name: 'France' }),
}))

const mockUseSearchParams = vi.mocked(useSearchParams)

const ngcRules = rules as unknown as NGCRules
const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const CAR_KM = 'transport . voiture . km' satisfies DottedName

const baseQuestions = createSimulator({
  model: createModel({ rules: ngcRules, logger }),
}).getQuestions().relevantQuestions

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

function encodeQuestionParam(question: DottedName): string {
  return question.replaceAll(' . ', '.').replaceAll(' ', '_')
}

/** Mimics Next's patched replaceState notifying useSearchParams subscribers. */
function installHistoryBridge(initialUrl: string) {
  const originalReplaceState = window.history.replaceState.bind(window.history)
  const listeners = new Set<() => void>()
  let snapshot = new URLSearchParams(
    new URL(initialUrl, window.location.origin).search
  )

  originalReplaceState(null, '', initialUrl)

  const replaceStateSpy = vi
    .spyOn(window.history, 'replaceState')
    .mockImplementation((state, unused, url) => {
      originalReplaceState(state, unused, url)
      snapshot = new URLSearchParams(window.location.search)
      listeners.forEach((listener) => listener())
    })

  mockUseSearchParams.mockImplementation(
    () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        () => snapshot,
        () => snapshot
      ) as unknown as ReturnType<typeof useSearchParams>
  )

  return {
    replaceStateSpy,
    restore: () => {
      replaceStateSpy.mockRestore()
    },
  }
}

function Probe() {
  const {
    currentQuestion,
    currentIndex,
    totalQuestions,
    relevantQuestions,
    forgottenQuestions,
    hasPrev,
    hasNext,
    goNext,
    goPrev,
    skip,
    goTo,
  } = useFormFlow()
  const { answerQuestion } = useSimulator()

  return (
    <>
      <span data-testid="current">{currentQuestion ?? ''}</span>
      <span data-testid="last-relevant">{relevantQuestions.at(-1) ?? ''}</span>
      <span data-testid="forgotten">{JSON.stringify(forgottenQuestions)}</span>
      <span data-testid="has-prev">{String(hasPrev)}</span>
      <span data-testid="has-next">{String(hasNext)}</span>
      <span data-testid="position">
        {currentIndex}/{totalQuestions}
      </span>
      <button onClick={() => goNext()}>next</button>
      <button
        onClick={() => {
          goNext()
          goNext()
        }}>
        double-next
      </button>
      <button onClick={() => goPrev()}>prev</button>
      <button onClick={() => skip()}>skip</button>
      <button onClick={() => goTo(baseQuestions[0])}>jump-first</button>
      <button
        onClick={() =>
          answerQuestion(CAR_USER, { kind: 'choices', value: 'propriétaire' })
        }>
        unlock car km
      </button>
    </>
  )
}

function renderForm(simulation: Simulation) {
  return render(
    <UserProvider userSession={null} simulation={simulation}>
      <EngineProvider rules={ngcRules}>
        <FormFlowProvider>
          <Probe />
        </FormFlowProvider>
      </EngineProvider>
    </UserProvider>
  )
}

describe('FormFlowProvider', { timeout: 30_000 }, () => {
  let restoreHistory: (() => void) | undefined

  beforeEach(() => {
    restoreHistory = undefined
    window.sessionStorage.clear()
  })

  afterEach(() => {
    restoreHistory?.()
    window.sessionStorage.clear()
  })

  it('canonicalizes an invalid URL via microtask while preserving locale and query params', async () => {
    const [first, second, third] = baseQuestions
    const bridge = installHistoryBridge(
      `/en/simulateur/bilan?utm_source=test&question=${encodeQuestionParam(third)}`
    )
    restoreHistory = bridge.restore

    renderForm(createSimulation({ foldedSteps: [first] }))

    expect(screen.getByTestId('current').textContent).toBe(second)
    expect(screen.getByTestId('has-prev').textContent).toBe('true')
    expect(screen.getByTestId('position').textContent).toBe(
      `1/${baseQuestions.length}`
    )

    await act(async () => {
      await Promise.resolve()
    })

    expect(window.location.pathname).toBe('/en/simulateur/bilan')
    expect(new URLSearchParams(window.location.search).get('utm_source')).toBe(
      'test'
    )
    expect(new URLSearchParams(window.location.search).get('question')).toBe(
      encodeQuestionParam(second)
    )

    act(() => {
      screen.getByRole('button', { name: 'next' }).click()
    })
    expect(screen.getByTestId('current').textContent).toBe(third)
    expect(window.location.pathname).toBe('/en/simulateur/bilan')
    expect(new URLSearchParams(window.location.search).get('utm_source')).toBe(
      'test'
    )
    expect(new URLSearchParams(window.location.search).get('question')).toBe(
      encodeQuestionParam(third)
    )

    act(() => {
      screen.getByRole('button', { name: 'prev' }).click()
    })
    expect(screen.getByTestId('current').textContent).toBe(second)

    act(() => {
      screen.getByRole('button', { name: 'jump-first' }).click()
    })
    expect(screen.getByTestId('current').textContent).toBe(first)
  })

  it('detects forgotten questions on the last question and keeps them at the end after navigating', () => {
    const first = baseQuestions[0]
    const last = baseQuestions.at(-1)!
    const foldedSteps = baseQuestions.filter((question) => question !== first)
    const bridge = installHistoryBridge(
      `/simulateur/bilan?question=${encodeQuestionParam(last)}`
    )
    restoreHistory = bridge.restore

    renderForm(createSimulation({ foldedSteps }))

    expect(screen.getByTestId('current').textContent).toBe(last)
    expect(JSON.parse(screen.getByTestId('forgotten').textContent)).toEqual([
      first,
    ])
    expect(screen.getByTestId('last-relevant').textContent).toBe(first)
    expect(screen.getByTestId('has-next').textContent).toBe('true')

    act(() => {
      screen.getByRole('button', { name: 'next' }).click()
    })

    expect(screen.getByTestId('current').textContent).toBe(first)
    expect(JSON.parse(screen.getByTestId('forgotten').textContent)).toEqual([
      first,
    ])
    expect(screen.getByTestId('last-relevant').textContent).toBe(first)
    expect(screen.getByTestId('has-next').textContent).toBe('false')
  })

  it('detects a forgotten question opened while on the last question and persists it on next', () => {
    const last = baseQuestions.at(-1)!
    const bridge = installHistoryBridge(
      `/simulateur/bilan?question=${encodeQuestionParam(last)}`
    )
    restoreHistory = bridge.restore

    renderForm(createSimulation({ foldedSteps: [...baseQuestions] }))

    expect(screen.getByTestId('current').textContent).toBe(last)
    expect(JSON.parse(screen.getByTestId('forgotten').textContent)).toEqual([])
    expect(screen.getByTestId('has-next').textContent).toBe('false')

    act(() => {
      screen.getByRole('button', { name: 'unlock car km' }).click()
    })

    const forgotten = JSON.parse(
      screen.getByTestId('forgotten').textContent
    ) as DottedName[]
    expect(forgotten).toContain(CAR_KM)
    expect(screen.getByTestId('has-next').textContent).toBe('true')

    act(() => {
      screen.getByRole('button', { name: 'next' }).click()
    })

    expect(screen.getByTestId('current').textContent).toBe(forgotten[0])
    expect(JSON.parse(screen.getByTestId('forgotten').textContent)).toEqual(
      forgotten
    )
  })

  it('throws from useFormFlow outside FormFlowProvider while useOptionalFormFlow returns undefined', () => {
    function OptionalProbe() {
      const flow = useOptionalFormFlow()
      return <span data-testid="optional">{flow ? 'present' : 'absent'}</span>
    }

    render(<OptionalProbe />)
    expect(screen.getByTestId('optional').textContent).toBe('absent')

    function StrictProbe() {
      useFormFlow()
      return null
    }

    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    expect(() => render(<StrictProbe />)).toThrow(
      'useFormFlow() requires an active FormFlowProvider.'
    )
    consoleError.mockRestore()
  })

  it('stays idempotent when goNext is invoked twice within the same render', () => {
    const [first, second] = baseQuestions
    const bridge = installHistoryBridge(
      `/simulateur/bilan?question=${encodeQuestionParam(first)}`
    )
    restoreHistory = bridge.restore

    renderForm(createSimulation())

    act(() => {
      screen.getByRole('button', { name: 'double-next' }).click()
    })

    expect(screen.getByTestId('current').textContent).toBe(second)
    expect(new URLSearchParams(window.location.search).get('question')).toBe(
      encodeQuestionParam(second)
    )
  })

  it('keeps the requested question in the URL when debug query param is set', async () => {
    const third = baseQuestions[2]
    const bridge = installHistoryBridge(
      `/simulateur/bilan?debug=true&question=${encodeQuestionParam(third)}`
    )
    restoreHistory = bridge.restore

    renderForm(createSimulation())

    await act(async () => {
      await Promise.resolve()
    })

    expect(screen.getByTestId('current').textContent).toBe(third)
    expect(new URLSearchParams(window.location.search).get('question')).toBe(
      encodeQuestionParam(third)
    )
  })

  it('does not re-render useFormFlow consumers when an answer draft is staged', () => {
    const surface = 'logement . surface' satisfies DottedName
    const bridge = installHistoryBridge(
      `/simulateur/bilan?question=${encodeQuestionParam(surface)}`
    )
    restoreHistory = bridge.restore

    const onFlowRender = vi.fn()

    function FlowReader() {
      const { currentQuestion } = useFormFlow()
      useEffect(() => {
        onFlowRender()
      })
      return <span data-testid="flow-question">{currentQuestion}</span>
    }

    function DraftStager() {
      const answerDrafts = useAnswerDrafts()
      return (
        <button
          onClick={() => {
            const view = answerDrafts.getQuestion(surface, {
              schedule: vi.fn(),
              cancel: vi.fn(),
            })
            if (view.kind === 'number') view.onChange(80)
          }}>
          stage-draft
        </button>
      )
    }

    render(
      <UserProvider
        userSession={null}
        simulation={createSimulation({ foldedSteps: [surface] })}>
        <EngineProvider rules={ngcRules}>
          <FormFlowProvider>
            <FlowReader />
            <DraftStager />
          </FormFlowProvider>
        </EngineProvider>
      </UserProvider>
    )

    const rendersBeforeDraft = onFlowRender.mock.calls.length
    act(() => {
      screen.getByRole('button', { name: 'stage-draft' }).click()
    })

    expect(onFlowRender).toHaveBeenCalledTimes(rendersBeforeDraft)
  })
})
