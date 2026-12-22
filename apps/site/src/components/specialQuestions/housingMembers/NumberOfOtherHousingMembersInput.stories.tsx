'use client'

import type { Meta, StoryObj } from '@storybook/nextjs'
import { useState } from 'react'
import NumberOfOtherHousingMembersInput from './NumberOfOtherHousingMembersInput'

const meta: Meta<typeof ControlledInput> = {
  title: 'Special Questions/Housing Members/NumberOfOtherHousingMembersInput',
  component: ControlledInput,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { initialValue: 0 },
}

export default meta
type Story = StoryObj<typeof ControlledInput>

export const Default: Story = {}

export const WithOtherMembers: Story = {
  args: { initialValue: 2 },
}

function ControlledInput({ initialValue }: { initialValue: number }) {
  const [value, setValue] = useState(initialValue)

  return (
    <div className="w-xl max-w-full">
      <NumberOfOtherHousingMembersInput value={value} onChange={setValue} />
    </div>
  )
}
