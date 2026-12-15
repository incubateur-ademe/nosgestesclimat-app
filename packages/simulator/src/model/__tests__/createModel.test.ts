import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json' with { type: 'json' }
import { describe, expect, it } from 'vitest'
import { silentLogger } from '../../__tests__/testSimulator.ts'
import { createModel, createSimulator } from '../../index.ts'

const CAR_USER = 'transport . voiture . utilisateur' satisfies DottedName
const HOT_DRINKS = 'alimentation . boisson . chaude' satisfies DottedName

describe('createModel', () => {
  it('scopes getQuestions to a custom root', () => {
    const model = createModel({
      rules: rules as never,
      root: 'transport',
      logger: silentLogger,
    })
    const simulator = createSimulator({
      model,
      state: { situation: {}, foldedSteps: [], status: 'not_started' },
      setState: () => {},
    })

    const { remainingQuestions } = simulator.getQuestions()
    expect(remainingQuestions).toContain(CAR_USER)
    expect(remainingQuestions).not.toContain(HOT_DRINKS)
  })
})
