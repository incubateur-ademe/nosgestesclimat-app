import type { Slider as SliderPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

const LARGE_VALUE_THRESHOLD = 100

export interface SliderNumberInputProps {
  id: string
  instructionLabel: string
  value: number | null
  onValueChange: (value: number | null) => void
  onValueCommit: (value: number) => void
  min: number
  max: number
  step?: number
  unit?: string
  hint?: string
  minLabel?: string
  maxLabel?: string
  editable?: boolean
  inputTestId?: string
  editLabel?: string
  keyboardHint?: string
  inputError?: string
}

export type SliderThumbProps = ComponentProps<typeof SliderPrimitive.Thumb> & {
  'data-testid'?: string
}

export interface SliderNumberInputModel {
  display: {
    value: number
    isLarge: boolean
  }
  editor: {
    inputTestId: string
    editLabel: string
    keyboardHint: string
    errorMessage: string
  }
  slider: {
    value: number[]
    onValueChange: (values: number[]) => void
    onValueCommit: (values: number[]) => void
    thumbProps: SliderThumbProps
  }
  bounds: {
    minLabel: string
    maxLabel: string
  }
}

export function buildSliderNumberInputModel(
  props: SliderNumberInputProps
): SliderNumberInputModel {
  const displayedValue = props.value ?? 0

  return {
    display: buildDisplay(displayedValue),
    editor: buildEditor(props, displayedValue),
    slider: buildSlider(props, displayedValue),
    bounds: buildBounds(props),
  }
}

function buildDisplay(
  displayedValue: number
): SliderNumberInputModel['display'] {
  return {
    value: displayedValue,
    isLarge: displayedValue > LARGE_VALUE_THRESHOLD,
  }
}

function buildEditor(
  props: SliderNumberInputProps,
  displayedValue: number
): SliderNumberInputModel['editor'] {
  return {
    inputTestId: props.inputTestId ?? `${props.id}-input`,
    editLabel:
      props.editLabel ??
      `Modifier la valeur : ${formatValue(displayedValue, props.unit)}`,
    keyboardHint: props.keyboardHint ?? 'Entrée pour modifier',
    errorMessage:
      props.inputError ?? formatDefaultError(props.min, props.max, props.unit),
  }
}

function buildSlider(
  props: SliderNumberInputProps,
  displayedValue: number
): SliderNumberInputModel['slider'] {
  return {
    value: [props.value ?? props.min],
    onValueChange: (values) => props.onValueChange(values[0]),
    onValueCommit: (values) => props.onValueCommit(values[0]),
    thumbProps: {
      'aria-labelledby': 'question-label',
      'aria-describedby': `${props.id}-instruction`,
      'aria-valuetext': formatValueText({
        value: displayedValue,
        unit: props.unit,
        hint: props.hint,
      }),
      'data-testid': props.id,
    },
  }
}

function buildBounds(
  props: SliderNumberInputProps
): SliderNumberInputModel['bounds'] {
  return {
    minLabel: formatBoundLabel({
      label: props.minLabel,
      bound: props.min,
      unit: props.unit,
    }),
    maxLabel: formatBoundLabel({
      label: props.maxLabel,
      bound: props.max,
      unit: props.unit,
    }),
  }
}

function formatDefaultError(min: number, max: number, unit?: string): string {
  const bounds = unit ? `${min} et ${max} ${unit}` : `${min} et ${max}`
  return `Saisissez un nombre entier entre ${bounds}.`
}

export function formatBoundLabel({
  label,
  bound,
  unit,
}: {
  label?: string
  bound: number
  unit?: string
}): string {
  if (label) return label
  return formatValue(bound, unit)
}

export function formatValue(value: number, unit?: string): string {
  return unit ? `${value} ${unit}` : String(value)
}

export function formatValueText({
  value,
  unit,
  hint,
}: {
  value: number
  unit?: string
  hint?: string
}): string {
  return [formatValue(value, unit), hint].filter(Boolean).join(', ')
}

/**
 * Returns the integer value only when the whole draft is a valid number
 * within the slider bounds. The draft itself is never modified.
 */
export function parseDraftValue(
  draft: string,
  min: number,
  max: number
): number | null {
  if (!/^\d+$/.test(draft)) return null

  const value = Number(draft)

  return value >= min && value <= max ? value : null
}
