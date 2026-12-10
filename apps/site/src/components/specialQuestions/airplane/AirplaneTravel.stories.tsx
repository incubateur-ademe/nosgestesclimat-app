// eslint-disable-next-line storybook/no-renderer-packages
import type { Meta, StoryObj } from '@storybook/nextjs'
import { useState } from 'react'

import AirplaneTravel from './AirplaneTravel'
import type {
  AirplaneTravelData,
  AirplaneTravelMode,
} from './airplaneTravel/types'

const PARIS_CDG = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
}

const BARCELONA_BCN = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
  city: 'Barcelona',
  country_code: 'ES',
}

const EMPTY_TRAVEL: AirplaneTravelData = {
  id: 'story-travel-1',
  departure: null,
  destination: null,
  type: 'roundTrip',
  count: 1,
}

const COMPLETE_TRAVEL: AirplaneTravelData = {
  ...EMPTY_TRAVEL,
  departure: PARIS_CDG,
  destination: BARCELONA_BCN,
}

interface ControlledAirplaneTravelProps {
  initialTravel: AirplaneTravelData
  initialMode?: AirplaneTravelMode
}

function ControlledAirplaneTravel({
  initialTravel,
  initialMode = 'edit',
}: ControlledAirplaneTravelProps) {
  const [travel, setTravel] = useState(initialTravel)
  const [mode, setMode] = useState<AirplaneTravelMode>(initialMode)

  return (
    <AirplaneTravel
      travel={travel}
      mode={mode}
      title="Voyage 1"
      onChange={setTravel}
      onModeChange={setMode}
      onRemove={() => undefined}
    />
  )
}

const meta: Meta<typeof ControlledAirplaneTravel> = {
  title: 'Special Questions/Airplane/AirplaneTravel',
  component: ControlledAirplaneTravel,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof ControlledAirplaneTravel>

export const EmptyEdit: Story = {
  args: {
    initialTravel: EMPTY_TRAVEL,
  },
}

export const CompletedEdit: Story = {
  args: {
    initialTravel: COMPLETE_TRAVEL,
  },
}

export const MinifiedRoundTrip: Story = {
  args: {
    initialTravel: {
      ...COMPLETE_TRAVEL,
      count: 2,
    },
    initialMode: 'minified',
  },
}

export const MinifiedOneWay: Story = {
  args: {
    initialTravel: {
      ...COMPLETE_TRAVEL,
      type: 'oneWay',
    },
    initialMode: 'minified',
  },
}
