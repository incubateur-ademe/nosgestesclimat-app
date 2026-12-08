// eslint-disable-next-line storybook/no-renderer-packages
import type { Meta, StoryObj } from '@storybook/nextjs'
import AirportComboBox from './AirportComboBox'

const meta: Meta<typeof AirportComboBox> = {
  title: 'Design System/Inputs/AirportComboBox',
  component: AirportComboBox,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    name: {
      control: 'text',
      description: 'Name attribute for the form field',
    },
    label: {
      control: 'text',
      description: 'Visible label of the field',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder of the search input',
    },
    helperText: {
      control: 'text',
      description: 'Helper text displayed below the label',
    },
    error: {
      control: 'text',
      description: 'Error message displayed below the field',
    },
    required: {
      control: 'boolean',
      description: 'Marks the field as required',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the field',
    },
    onChange: {
      action: 'changed',
      description: 'Called when an airport is selected',
    },
  },
}

export default meta
type Story = StoryObj<typeof AirportComboBox>

export const Default: Story = {
  args: {
    name: 'airport',
    label: 'Aéroport de départ',
    helperText: 'Recherchez un aéroport par son code IATA, sa ville ou son nom',
  },
}

export const WithValue: Story = {
  args: {
    name: 'airport-with-value',
    label: 'Aéroport de départ',
    defaultValue: {
      iata: 'CDG',
      airport: 'Paris Charles de Gaulle Airport',
      city: 'Paris',
      country_code: 'FR',
    },
  },
}

export const Disabled: Story = {
  args: {
    name: 'airport-disabled',
    label: 'Aéroport de départ',
    defaultValue: {
      iata: 'CDG',
      airport: 'Paris Charles de Gaulle Airport',
      city: 'Paris',
      country_code: 'FR',
    },
    disabled: true,
  },
}
