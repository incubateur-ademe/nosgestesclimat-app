'use client'

import type { Meta, StoryObj } from '@storybook/nextjs'
import { useState } from 'react'
import PartTimeHousingMembersList from './PartTimeHousingMembersList'
import type { PartTimeHousingMemberData } from './partTimeHousingMember/types'

const meta: Meta<typeof ControlledList> = {
  title: 'Special Questions/Housing Members/PartTimeHousingMembersList',
  component: ControlledList,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { initialMembers: [] },
}

export default meta
type Story = StoryObj<typeof ControlledList>

export const Empty: Story = {}

export const WithMembers: Story = {
  args: {
    initialMembers: [
      { id: 'member-0', frequency: 'half' },
      { id: 'member-1', frequency: 'half' },
    ],
  },
}

export const AdditionDisabled: Story = {
  args: { canAdd: false },
}

function ControlledList({
  initialMembers,
  canAdd,
}: {
  initialMembers: PartTimeHousingMemberData[]
  canAdd?: boolean
}) {
  const [members, setMembers] = useState(initialMembers)

  return (
    <div className="w-xl max-w-full">
      <PartTimeHousingMembersList
        members={members}
        onChange={setMembers}
        canAdd={canAdd}
      />
    </div>
  )
}
