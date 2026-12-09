'use client'

// eslint-disable-next-line storybook/no-renderer-packages
import type { Meta, StoryObj } from '@storybook/nextjs'
import { type ComponentProps, useState } from 'react'
import SliderNumberInput from './SliderNumberInput'

const meta: Meta<typeof SliderNumberInput> = {
  title: 'Design System/Inputs/SliderNumberInput',
  component: SliderNumberInput,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    id: 'housing-surface-slider',
    instructionLabel:
      'Utilisez le curseur ou sélectionnez la valeur pour la modifier :',
    value: 87,
    onValueChange: () => {},
    onValueCommit: () => {},
    min: 0,
    max: 300,
    unit: 'm²',
    hint: 'environ un 3 pièces (2 chambres)',
    minLabel: '0 m²',
    maxLabel: '300 m²',
    inputTestId: 'logement . surface',
    keyboardHint: 'Entrée pour modifier',
    inputError: 'Saisissez un nombre entier entre 0 et 300 m².',
  },
}

export default meta
type Story = StoryObj<typeof SliderNumberInput>

function SliderStory(args: ComponentProps<typeof SliderNumberInput>) {
  const [value, setValue] = useState<number | null>(87)

  return (
    <div className="w-xl max-w-full">
      <p id="question-label" className="mb-2 font-medium">
        Quelle est la surface de votre logement ?
      </p>
      <SliderNumberInput
        {...args}
        value={value}
        onValueChange={setValue}
        onValueCommit={(nextValue) => setValue(nextValue)}
        editLabel={`Modifier la surface : ${value ?? 0} m²`}
      />
    </div>
  )
}

export const Default: Story = {
  render: (args) => <SliderStory {...args} />,
}

export const Editable: Story = {
  args: {
    editable: true,
  },
  render: (args) => <SliderStory {...args} />,
}
