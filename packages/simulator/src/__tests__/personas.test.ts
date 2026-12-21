import type { DottedName, Persona } from '@incubateur-ademe/nosgestesclimat'
import personas from '@incubateur-ademe/nosgestesclimat/public/personas-fr.json' with { type: 'json' }
import { describe, expect, it } from 'vitest'
import {
  isSelectedQuestion,
  MAJOR_QUESTION_NAMESPACES,
  orderedTestCategories,
  type Answer,
  type QuestionSelection,
  type SimulationStatus,
  type Simulator,
} from '../index.ts'
import {
  createTestFlowController,
  createTestSimulator,
} from './testSimulator.ts'

const unquote = (choice: string) =>
  choice.startsWith("'") ? choice.slice(1, -1) : choice

function getPersonaAnswer(
  simulator: Simulator,
  question: DottedName,
  situation: Persona['situation']
): Answer | undefined {
  const { kind, mosaicChildren } = simulator.getQuestion(question)
  const raw = situation[question]

  switch (kind) {
    case 'boolean':
      return raw === 'oui'
        ? { kind, value: true }
        : raw === 'non'
          ? { kind, value: false }
          : undefined
    case 'number':
      return typeof raw === 'number' ? { kind, value: raw } : undefined
    case 'choices':
      return typeof raw === 'string' ? { kind, value: unquote(raw) } : undefined
    case 'selectMosaic': {
      // The UI only checks the children marked "oui"; an all-"non" mosaic is skipped.
      if (!mosaicChildren.some((child) => situation[child] === 'oui')) {
        return undefined
      }
      const children: Partial<Record<DottedName, boolean>> = Object.fromEntries(
        mosaicChildren.map((child) => [child, situation[child] === 'oui'])
      )
      return { kind, none: false, children }
    }
    case 'numberMosaic': {
      if (
        !mosaicChildren.some((child) => typeof situation[child] === 'number')
      ) {
        return undefined
      }
      const children: Partial<Record<DottedName, number>> = Object.fromEntries(
        mosaicChildren.map((child) => {
          const value = situation[child]
          return [child, typeof value === 'number' ? value : 0]
        })
      )
      return { kind, none: false, children }
    }
    default:
      return undefined
  }
}

function playPhase(
  situation: Persona['situation'],
  {
    initialState,
    lockedFoldedSteps,
    questionSelection,
    status,
  }: {
    initialState?: {
      situation: Simulator['situation']
      foldedSteps: Simulator['foldedSteps']
    }
    lockedFoldedSteps?: readonly DottedName[]
    questionSelection: QuestionSelection
    status?: SimulationStatus
  }
) {
  const simulator = createTestSimulator({
    ...initialState,
    lockedFoldedSteps,
    questionSelection,
  })
  const flowController = createTestFlowController(simulator, { status })
  const askedQuestions = new Set<DottedName>()

  while (true) {
    const currentFlow = flowController.flow
    const question = currentFlow.currentQuestion
    if (!question) break
    // The last folded question shows the end button instead of a Next button.
    if (!currentFlow.hasNext && simulator.getQuestion(question).isFolded) {
      break
    }

    const questionProjection = simulator.getQuestion(question)
    askedQuestions.add(question)
    for (const child of questionProjection.mosaicChildren) {
      askedQuestions.add(child)
    }

    const answer = getPersonaAnswer(simulator, question, situation)
    if (!answer) {
      currentFlow.skip()
    } else {
      simulator.answerQuestion(question, answer)
      currentFlow.goNext()
    }
  }

  // Clicking the end button runs goNext, which dismisses the last notification.
  const finalFlow = flowController.flow
  finalFlow.goNext()
  return { simulator, askedQuestions, status: finalFlow.status }
}

function serializeSnapshot(simulator: Simulator) {
  const situation = Object.fromEntries(
    Object.entries(simulator.situation).sort(([a], [b]) => a.localeCompare(b))
  )
  return `${JSON.stringify({ situation, foldedSteps: simulator.foldedSteps }, null, 2)}\n`
}

describe('personas', { timeout: 20_000 }, () => {
  for (const [dottedName, persona] of Object.entries(personas)) {
    const name = dottedName.replace('personas . ', '').replaceAll(' ', '-')

    it(`writes the expected situation and folded steps for persona « ${persona.nom} » across major and minor phases`, async () => {
      const major = playPhase(persona.situation, {
        questionSelection: MAJOR_QUESTION_NAMESPACES,
      })
      const uncoveredMajor = Object.keys(persona.situation).filter(
        (key) =>
          isSelectedQuestion(key as DottedName, MAJOR_QUESTION_NAMESPACES) &&
          !major.askedQuestions.has(key as DottedName)
      )
      expect(uncoveredMajor).toEqual([])
      expect(major.status).toBe('major_questions_result_seen')

      await expect(serializeSnapshot(major.simulator)).toMatchFileSnapshot(
        `./__snapshots__/personas.test.ts/${name}.json`
      )

      const minor = playPhase(persona.situation, {
        initialState: {
          situation: major.simulator.situation,
          foldedSteps: major.simulator.foldedSteps,
        },
        lockedFoldedSteps: major.simulator.foldedSteps,
        questionSelection: orderedTestCategories,
        status: 'answering_minor_questions',
      })
      const reaskedFromPhase1 = [...minor.askedQuestions].filter((question) =>
        major.simulator.foldedSteps.includes(question)
      )
      expect(reaskedFromPhase1).toEqual([])

      const uncovered = Object.keys(persona.situation).filter(
        (key) =>
          !major.askedQuestions.has(key as DottedName) &&
          !minor.askedQuestions.has(key as DottedName)
      )
      expect(uncovered).toEqual([])
      expect(minor.status).toBe('full_result_seen')

      await expect(serializeSnapshot(minor.simulator)).toMatchFileSnapshot(
        `./__snapshots__/personas.test.ts/${name}.minor.json`
      )
    })
  }
})
