// eslint-disable-next-line storybook/no-renderer-packages
import type { Meta, StoryObj } from '@storybook/nextjs'
import { useState } from 'react'

import AirplaneTravel from './AirplaneTravel'
import {
  COMPLETE_TRAVEL,
  EMPTY_TRAVEL,
} from './airplaneTravel/fixtures'
import type { AirplaneTravel as AirplaneTravelModel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import type { AirplaneTravelMode } from './airplaneTravel/types'

interface ControlledAirplaneTravelProps {
  initialTravel: AirplaneTravelModel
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
