'use client'

import type { Meta, StoryObj } from '@storybook/nextjs'
import { useState } from 'react'
import PartTimeHousingMember from './PartTimeHousingMember'
import type {
  PartTimeHousingMemberData,
  PartTimeHousingMemberFrequency,
} from './partTimeHousingMember/types'

const meta: Meta<typeof ControlledMember> = {
  title: 'Special Questions/Housing Members/PartTimeHousingMember',
  component: ControlledMember,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof ControlledMember>

export const Unselected: Story = {}

export const Selected: Story = {
  args: { initialFrequency: 'half' },
}

export const WithDisabledFrequency: Story = {
  args: { disabledFrequencies: ['threeQuarters'] },
}

function ControlledMember({
  initialFrequency,
  disabledFrequencies,
}: {
  initialFrequency?: PartTimeHousingMemberFrequency
  disabledFrequencies?: PartTimeHousingMemberFrequency[]
}) {
  const [member, setMember] = useState<PartTimeHousingMemberData>({
    id: 'member-1',
    frequency: initialFrequency,
  })

  return (
    <div className="w-xl max-w-full">
      <PartTimeHousingMember
        member={member}
        personNumber={1}
        onChange={setMember}
        onRemove={() => undefined}
        disabledFrequencies={disabledFrequencies}
      />
    </div>
  )
}
