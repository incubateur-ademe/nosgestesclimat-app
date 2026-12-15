'use client'

import _logger from '@/logger/logger.browser'
import { isServerSide } from '@/utils/nextjs/isServerSide'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import { invariant } from '@nosgestesclimat/core/lib/invariant'
import {
  createAnswerEditor,
  createCommitScheduler,
  createModel,
  createSimulator,
  type AnswerDraft,
  type AnswerEditor,
  type SimulationState,
  type Simulator,
  type SimulatorModel,
} from '@nosgestesclimat/simulator'
import { notFound } from 'next/navigation'
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useMemo,
  useState,
} from 'react'

const logger = _logger.child({ scope: 'site.engine.simulator' })

const ModelContext = createContext<SimulatorModel | undefined>(undefined)

const SimulatorContext = createContext<Simulator | undefined>(undefined)

const AnswerEditorContext = createContext<AnswerEditor | undefined>(undefined)

/** Static metadata for one rule, bound to the compiled model so simulation updates do not trigger rerenders. */
export function useRule(dottedName: DottedName) {
  const model = useContext(ModelContext)
  invariant(
    model,
    'useRule() requires a loaded model inside SimulatorProvider.'
  )
  return useMemo(() => model.getRule(dottedName), [model, dottedName])
}

/** The simulator loaded by SimulatorProvider. Throws when absent. */
export function useSimulator(): Simulator {
  const simulator = useContext(SimulatorContext)
  invariant(
    simulator,
    'useSimulator() requires a loaded simulator. Use useOptionalSimulator() where it may be absent, e.g. during server rendering.'
  )
  return simulator
}

/** The simulator, or undefined during server rendering. */
export function useOptionalSimulator(): Simulator | undefined {
  return useContext(SimulatorContext)
}

/** The answer drafts controller loaded by SimulatorProvider. */
export function useAnswerEditor(): AnswerEditor {
  const answerEditor = useContext(AnswerEditorContext)
  invariant(
    answerEditor,
    'useAnswerEditor() requires a loaded simulator inside SimulatorProvider.'
  )
  return answerEditor
}

interface Props {
  rules: Partial<NGCRules>
  root?: DottedName
  initialState?: Partial<SimulationState>
}

export default function SimulatorProvider({
  rules,
  root = 'bilan',
  initialState,
  children,
}: PropsWithChildren<Props>) {
  const [state, setState] = useState<SimulationState>(() => ({
    situation: initialState?.situation ?? {},
    foldedSteps: initialState?.foldedSteps ?? [],
    status: initialState?.status ?? 'not_started',
  }))
  const [draft, setDraft] = useState<AnswerDraft | undefined>(undefined)
  const [commitScheduler] = useState(createCommitScheduler)

  const model = useMemo(
    () => (isServerSide() ? undefined : createModel({ rules, root, logger })),
    [rules, root]
  )

  const simulator = useMemo<Simulator | undefined>(
    () =>
      model &&
      createSimulator({
        model,
        state,
        setState,
      }),
    [model, state]
  )

  const answerEditor = useMemo<AnswerEditor | undefined>(
    () =>
      simulator &&
      createAnswerEditor({
        simulator,
        draft,
        setDraft,
        scheduler: commitScheduler,
      }),
    [simulator, draft, commitScheduler]
  )

  if (simulator && !simulator.hasRule(root)) {
    notFound()
  }

  return (
    <ModelContext.Provider value={model}>
      <SimulatorContext.Provider value={simulator}>
        <AnswerEditorContext.Provider value={answerEditor}>
          {children}
        </AnswerEditorContext.Provider>
      </SimulatorContext.Provider>
    </ModelContext.Provider>
  )
}
