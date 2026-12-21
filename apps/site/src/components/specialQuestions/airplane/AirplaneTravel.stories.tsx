// eslint-disable-next-line storybook/no-renderer-packages
import type { Meta, StoryObj } from '@storybook/nextjs'
import { useState } from 'react'

import AirplaneTravel from './AirplaneTravel'
import {
  COMPLETE_TRAVEL,
  EMPTY_TRAVEL,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

import type { AirplaneTravelMode } from './airplaneTravel/types'

interface AirplaneTravelControllerProps {
  initialTravel: PartialAirplaneTravel
  initialMode?: AirplaneTravelMode
}

function AirplaneTravelController({
  initialTravel,
  initialMode = 'edit',
}: AirplaneTravelControllerProps) {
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

const meta: Meta<typeof AirplaneTravelController> = {
  title: 'Special Questions/Airplane/AirplaneTravel',
  component: AirplaneTravelController,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof AirplaneTravelController>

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
