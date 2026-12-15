import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'
import type { Simulation } from '@/helpers/server/model/simulations'
import { useRule } from '@/publicodes-state'
import EngineProvider from '@/publicodes-state/providers/engineProvider/provider'
import UserProvider from '@/publicodes-state/providers/userProvider/provider'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import rules from '@incubateur-ademe/nosgestesclimat/public/co2-model.FR-lang.fr.json'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { computeAirplaneTravelsInKilometersByTravelLength } from '../../airplaneTravel/helpers/computeAirplaneTravelsInKilometersByTravelLength'
import type { AirplaneTravelData } from '../../airplaneTravel/types'
import {
  AIRPLANE_TRAVEL_AMORTIZED_QUESTION,
  AIRPLANE_TRAVEL_ANNUAL_QUESTION,
} from '../constants'
import { useAirplaneTravelLengthSync } from '../useAirplaneTravelLengthSync'

vi.mock('@/services/geolocation/get-geolocation', () => ({
  getGeolocation: () => Promise.resolve({ code: 'FR', name: 'France' }),
}))

const AIRPLANE_RULE = 'transport . avion' as DottedName
const SHORT_HAUL_KM_RULE =
  'transport . avion . court courrier . km' as DottedName
const SHORT_HAUL_EMISSION_PER_KM = 0.3

const CDG: AirportOption = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
  latitude: 49.0032,
  longitude: 2.567,
}

const BCN: AirportOption = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
  city: 'Barcelona',
  country_code: 'ES',
  latitude: 41.303,
  longitude: 2.0759,
}

const SHORT_TRAVEL: AirplaneTravelData = {
  id: 'travel-short',
  departure: CDG,
  destination: BCN,
  type: 'oneWay',
  count: 1,
}

function createSimulation(usager: string): Simulation {
  return {
    id: 'simulation-id',
    date: new Date(),
    situation: {
      ['transport . avion . usager' as DottedName]: `'${usager}'`,
    },
    foldedSteps: [],
    computedResults: { carbone: {}, eau: {} },
    status: 'not_started',
    model: 'FR-fr-9.9.9',
  } as unknown as Simulation
}

function Probe({
  question,
  travels,
}: {
  question: DottedName
  travels: AirplaneTravelData[]
}) {
  const { syncTravels } = useAirplaneTravelLengthSync(question)
  const { numericValue: airplaneValue } = useRule(AIRPLANE_RULE)
  const { numericValue: shortHaulKm } = useRule(SHORT_HAUL_KM_RULE)
  const { isFolded } = useRule(question)

  return (
    <>
      <span data-testid="airplane-value">{airplaneValue}</span>
      <span data-testid="short-haul-km">{shortHaulKm}</span>
      <span data-testid="is-folded">{String(isFolded)}</span>
      <button onClick={() => syncTravels(travels)}>sync</button>
    </>
  )
}

function Tree({
  question,
  travels,
  usager,
}: {
  question: DottedName
  travels: AirplaneTravelData[]
  usager: string
}) {
  return (
    <UserProvider userSession={null} simulation={createSimulation(usager)}>
      <EngineProvider rules={rules as unknown as NGCRules}>
        <Probe question={question} travels={travels} />
      </EngineProvider>
    </UserProvider>
  )
}

describe('useAirplaneTravelLengthSync with the real publicodes engine', () => {
  it('writes the km rules, updates the airplane footprint and folds the question', async () => {
    render(
      <Tree
        question={AIRPLANE_TRAVEL_ANNUAL_QUESTION}
        travels={[SHORT_TRAVEL]}
        usager="fréquemment"
      />
    )

    await userEvent.click(screen.getByRole('button', { name: 'sync' }))

    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
    ])

    expect(Number(screen.getByTestId('short-haul-km').textContent)).toBeCloseTo(
      expected.shortHaulKilometers,
      5
    )
    expect(
      Number(screen.getByTestId('airplane-value').textContent)
    ).toBeCloseTo(expected.shortHaulKilometers * SHORT_HAUL_EMISSION_PER_KM, 5)
    expect(screen.getByTestId('is-folded')).toHaveTextContent('true')
  }, 30_000)

  it('divides the written distances by the model amortization for vols amortis', async () => {
    render(
      <Tree
        question={AIRPLANE_TRAVEL_AMORTIZED_QUESTION}
        travels={[SHORT_TRAVEL]}
        usager="occasionnellement"
      />
    )

    await userEvent.click(screen.getByRole('button', { name: 'sync' }))

    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
    ])

    expect(Number(screen.getByTestId('short-haul-km').textContent)).toBeCloseTo(
      expected.shortHaulKilometers / 3,
      5
    )
    expect(
      Number(screen.getByTestId('airplane-value').textContent)
    ).toBeCloseTo(
      (expected.shortHaulKilometers / 3) * SHORT_HAUL_EMISSION_PER_KM,
      5
    )
    expect(screen.getByTestId('is-folded')).toHaveTextContent('true')
  }, 30_000)
})
