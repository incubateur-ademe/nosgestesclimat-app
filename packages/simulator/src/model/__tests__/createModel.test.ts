import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import { describe, expect, it } from 'vitest'
import { CAR_USER, HOT_DRINKS } from '../../__tests__/questions.ts'
import { silentLogger } from '../../__tests__/testSimulator.ts'
import { createModel, createSimulator } from '../../index.ts'

describe('createModel', () => {
  it('scopes getQuestions to custom targets', () => {
    const model = createModel({
      rules: rules as never,
      targets: ['transport'],
      logger: silentLogger,
    })
    const simulator = createSimulator({
      model,
      state: { situation: {}, foldedSteps: [] },
      setState: () => {},
      questionSelection: ['transport', 'alimentation'],
    })

    const { remainingQuestions } = simulator.getQuestions()
    expect(remainingQuestions).toContain(CAR_USER)
    expect(remainingQuestions).not.toContain(HOT_DRINKS)
  })
})
