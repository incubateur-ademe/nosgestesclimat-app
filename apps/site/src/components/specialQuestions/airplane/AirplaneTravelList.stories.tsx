// eslint-disable-next-line storybook/no-renderer-packages
import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import type { Meta, StoryObj } from '@storybook/nextjs'

import AirplaneTravelList from './AirplaneTravelList'
import {
  BCN,
  CDG,
  LHR,
  createAirplaneTravel,
} from './airplaneTravel/fixtures'

const EMPTY_TRAVELS: AirplaneTravel[] = []

const COMPLETE_TRAVELS: AirplaneTravel[] = [
  createAirplaneTravel({
    id: 'story-travel-1',
    departure: CDG,
    destination: BCN,
    type: 'roundTrip',
    count: 2,
  }),
  createAirplaneTravel({
    id: 'story-travel-2',
    departure: CDG,
    destination: LHR,
    type: 'oneWay',
    count: 1,
  }),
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
