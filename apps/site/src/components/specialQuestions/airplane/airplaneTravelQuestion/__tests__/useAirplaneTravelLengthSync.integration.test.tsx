import SimulatorProvider, {
  useSimulator,
} from '@/providers/simulator/SimulatorProvider'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json'
import { computeAirplaneTravelsInKilometersByTravelLength } from '@nosgestesclimat/core/features/airplane-travel/helpers/compute-airplane-travels-in-kilometers-by-travel-length'
import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import {
  BCN,
  CDG,
  createCompleteAirplaneTravel,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import { AIRPLANE_TRAVEL_ANNUAL_QUESTION } from '../constants'
import { useAirplaneTravelLengthSync } from '../useAirplaneTravelLengthSync'

const AIRPLANE_RULE = 'transport . avion' as DottedName
const SHORT_HAUL_KM_RULE =
  'transport . avion . court courrier . km' as DottedName
const SHORT_HAUL_EMISSION_PER_KM = 0.3

const SHORT_TRAVEL: AirplaneTravel = createCompleteAirplaneTravel({
  id: 'travel-short',
  departure: CDG,
  destination: BCN,
  type: 'oneWay',
  count: 1,
})

function Probe({
  question,
  travels,
}: {
  question: DottedName
  travels: AirplaneTravel[]
}) {
  const { syncTravels } = useAirplaneTravelLengthSync(question)
  const simulator = useSimulator()
  const { isFolded } = simulator.getQuestion(question)

  return (
    <>
      <span data-testid="airplane-value">
        {simulator.getNumericValue(AIRPLANE_RULE)}
      </span>
      <span data-testid="short-haul-km">
        {simulator.getNumericValue(SHORT_HAUL_KM_RULE)}
      </span>
      <span data-testid="is-folded">{String(isFolded)}</span>
      <button onClick={() => syncTravels(travels)}>sync</button>
    </>
  )
}

function Tree({
  question,
  travels,
}: {
  question: DottedName
  travels: AirplaneTravel[]
}) {
  return (
    <SimulatorProvider
      rules={rules as unknown as NGCRules}
      initialState={{
        situation: {
          ['transport . avion . usager' as DottedName]: "'fréquemment'",
        },
      }}>
      <Probe question={question} travels={travels} />
    </SimulatorProvider>
  )
}

describe('useAirplaneTravelLengthSync with the real publicodes engine', () => {
  it('writes the km rules, updates the airplane footprint and folds the question', async () => {
    render(
      <Tree
        question={AIRPLANE_TRAVEL_ANNUAL_QUESTION}
        travels={[SHORT_TRAVEL]}
      />
    )

    await userEvent.click(screen.getByRole('button', { name: 'sync' }))

    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
    ])

    // The computed short-haul kilometers must be written into the publicodes km rule
    expect(Number(screen.getByTestId('short-haul-km').textContent)).toBeCloseTo(
      expected.shortHaulKilometers,
      5
    )
    // The km rule must propagate to the airplane footprint (km * emission factor)
    // and the parent question must be folded
    expect(
      Number(screen.getByTestId('airplane-value').textContent)
    ).toBeCloseTo(expected.shortHaulKilometers * SHORT_HAUL_EMISSION_PER_KM, 5)
    expect(screen.getByTestId('is-folded')).toHaveTextContent('true')
  }, 30_000)
})
