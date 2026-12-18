import type { DottedName, Persona } from '@incubateur-ademe/nosgestesclimat'
import personas from '@incubateur-ademe/nosgestesclimat/public/personas-fr.json' with { type: 'json' }
import { describe, expect, it } from 'vitest'
import {
  isSelectedQuestion,
  MAJOR_QUESTION_ROOTS,
  type Answer,
  type Simulator,
} from '../index.ts'
import {
  createTestFlowController,
  createTestSimulator,
  testModel,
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

function playPersona(situation: Persona['situation']) {
  const simulator = createTestSimulator()
  const flowController = createTestFlowController(simulator)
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
    // Hidden conditional mosaic options set to "non" in a persona are already off.
    for (const child of testModel.getRule(question).mosaic?.children ?? []) {
      if (situation[child] === 'non') {
        askedQuestions.add(child)
      }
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
  flowController.flow.goNext()
  return { simulator, askedQuestions }
}

describe('personas', () => {
  for (const [dottedName, persona] of Object.entries(personas)) {
    it(`writes the expected situation and folded steps for persona « ${persona.nom} »`, async () => {
      const { simulator, askedQuestions } = playPersona(persona.situation)
      const uncovered = Object.keys(persona.situation).filter(
        (dottedName) =>
          isSelectedQuestion(dottedName as DottedName, MAJOR_QUESTION_ROOTS) &&
          !askedQuestions.has(dottedName as DottedName)
      )
      expect(uncovered).toEqual([])

      const situation = Object.fromEntries(
        Object.entries(simulator.situation).sort(([a], [b]) =>
          a.localeCompare(b)
        )
      )
      const snapshot = JSON.stringify(
        { situation, foldedSteps: simulator.foldedSteps },
        null,
        2
      )
      const name = dottedName.replace('personas . ', '').replaceAll(' ', '-')

      await expect(`${snapshot}\n`).toMatchFileSnapshot(
        `./__snapshots__/personas.test.ts/${name}.json`
      )
    })
  }
})
