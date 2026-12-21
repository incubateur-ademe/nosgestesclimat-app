// eslint-disable-next-line storybook/no-renderer-packages
import type { Meta, StoryObj } from '@storybook/nextjs'
import { useState } from 'react'

import AirplaneTravelList from './AirplaneTravelList'
import {
  BCN,
  CDG,
  LHR,
  createAirplaneTravel,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

const EMPTY_TRAVELS: PartialAirplaneTravel[] = []

const COMPLETE_TRAVELS: PartialAirplaneTravel[] = [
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

function AirplaneTravelListController({
  travels,
}: {
  travels: PartialAirplaneTravel[]
}) {
  const [currentTravels, setCurrentTravels] = useState(travels)

  return (
    <AirplaneTravelList travels={currentTravels} onChange={setCurrentTravels} />
  )
}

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
    travels: EMPTY_TRAVELS,
    onChange: () => undefined,
  },
  render: ({ travels }) => <AirplaneTravelListController travels={travels} />,
}

export const WithCompletedTravels: Story = {
  args: {
    travels: COMPLETE_TRAVELS,
    onChange: () => undefined,
  },
  render: ({ travels }) => <AirplaneTravelListController travels={travels} />,
}
