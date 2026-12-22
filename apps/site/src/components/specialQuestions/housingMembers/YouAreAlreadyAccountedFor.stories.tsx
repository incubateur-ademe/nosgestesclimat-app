import type { Meta, StoryObj } from '@storybook/nextjs'
import YouAreAlreadyAccountedFor from './YouAreAlreadyAccountedFor'

const meta: Meta<typeof YouAreAlreadyAccountedFor> = {
  title: 'Special Questions/Housing Members/YouAreAlreadyAccountedFor',
  component: YouAreAlreadyAccountedFor,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof YouAreAlreadyAccountedFor>

export const Default: Story = {
  render: (args) => (
    <div className="w-xl max-w-full">
      <YouAreAlreadyAccountedFor {...args} />
    </div>
  ),
}
