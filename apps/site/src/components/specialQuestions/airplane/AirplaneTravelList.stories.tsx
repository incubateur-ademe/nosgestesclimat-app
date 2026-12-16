// eslint-disable-next-line storybook/no-renderer-packages
import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import type { Meta, StoryObj } from '@storybook/nextjs'

import AirplaneTravelList from './AirplaneTravelList'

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

const LONDON_LHR = {
  iata: 'LHR',
  airport: 'London Heathrow Airport',
  city: 'London',
  country_code: 'GB',
}

const EMPTY_TRAVELS: AirplaneTravel[] = []

const COMPLETE_TRAVELS: AirplaneTravel[] = [
  {
    id: 'story-travel-1',
    departure: PARIS_CDG,
    destination: BARCELONA_BCN,
    type: 'roundTrip',
    count: 2,
  },
  {
    id: 'story-travel-2',
    departure: PARIS_CDG,
    destination: LONDON_LHR,
    type: 'oneWay',
    count: 1,
  },
]

const meta: Meta<typeof AirplaneTravelList> = {
  title: 'Special Questions/Airplane/AirplaneTravelList',
  component: AirplaneTravelList,
  decorators: [
    (Story) => (
      <div className="w-full max-w-3xl min-w-0">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof AirplaneTravelList>

export const Empty: Story = {
  args: {
    initialTravels: EMPTY_TRAVELS,
  },
}

export const WithCompletedTravels: Story = {
  args: {
    initialTravels: COMPLETE_TRAVELS,
  },
}
