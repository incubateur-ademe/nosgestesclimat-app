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
    instructionLabel: 'Utilisez le curseur ou saisissez une valeur :',
    value: 87,
    onValueChange: () => {},
    onValueCommit: () => {},
    min: 0,
    max: 300,
    inputMax: 999,
    unit: 'm²',
    hint: 'environ un 3 pièces (2 chambres)',
    minLabel: '0 m²',
    maxLabel: '300 m² et +',
    exactValueLabel: 'Surface exacte',
    exactValueMention: 'Facultatif',
    exactValueDescription:
      'Votre logement fait plus de 300 m² ? Précisez sa surface pour un résultat plus juste.',
    exactValuePlaceholder: 'Ex : 350',
    inputTestId: 'logement . surface',
    inputError: 'Saisissez un nombre entier entre 301 et 999 m².',
  },
}

export default meta
type Story = StoryObj<typeof SliderNumberInput>

function SliderStory(args: ComponentProps<typeof SliderNumberInput>) {
  const [value, setValue] = useState<number | null>(args.value ?? 87)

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
      />
    </div>
  )
}

export const Default: Story = {
  render: (args) => <SliderStory {...args} />,
}

export const AboveMax: Story = {
  args: {
    value: 350,
  },
  render: (args) => <SliderStory {...args} />,
}
