import type { Slider as SliderPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import * as v from 'valibot'

const LARGE_VALUE_THRESHOLD = 100

export interface SliderNumberInputProps {
  id: string
  instructionLabel: string
  value: number | null
  onValueChange: (value: number | null) => void
  onValueCommit: (value: number) => void
  min: number
  /** Maximum value of the slider. */
  max: number
  /** Maximum value accepted by the text input. Defaults to `max`. */
  inputMax?: number
  step?: number
  unit?: string
  hint?: string
  minLabel?: string
  maxLabel?: string
  inputTestId?: string
  inputError?: string
}

export type SliderThumbProps = ComponentProps<typeof SliderPrimitive.Thumb> & {
  'data-testid'?: string
}

export interface SliderNumberInputModel {
  display: {
    isLarge: boolean
  }
  editor: {
    inputTestId: string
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
    editor: buildEditor(props),
    slider: buildSlider(props, displayedValue),
    bounds: buildBounds(props, displayedValue),
  }
}

function buildDisplay(
  displayedValue: number
): SliderNumberInputModel['display'] {
  return {
    isLarge: displayedValue > LARGE_VALUE_THRESHOLD,
  }
}

function buildEditor(
  props: SliderNumberInputProps
): SliderNumberInputModel['editor'] {
  return {
    inputTestId: props.inputTestId ?? `${props.id}-input`,
    errorMessage:
      props.inputError ??
      formatDefaultError(props.min, props.inputMax ?? props.max, props.unit),
  }
}

function buildSlider(
  props: SliderNumberInputProps,
  displayedValue: number
): SliderNumberInputModel['slider'] {
  return {
    value: [Math.min(props.value ?? props.min, props.max)],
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
  props: SliderNumberInputProps,
  displayedValue: number
): SliderNumberInputModel['bounds'] {
  const maxLabel = formatBoundLabel({
    label: props.maxLabel,
    bound: props.max,
    unit: props.unit,
  })

  return {
    minLabel: formatBoundLabel({
      label: props.minLabel,
      bound: props.min,
      unit: props.unit,
    }),
    maxLabel: displayedValue > props.max ? `+${maxLabel}` : maxLabel,
  }
}

function formatDefaultError(
  min: number,
  inputMax: number,
  unit?: string
): string {
  const bounds = unit
    ? `${min} et ${inputMax} ${unit}`
    : `${min} et ${inputMax}`
  return `Saisissez un nombre entier entre ${bounds}.`
}

function formatBoundLabel({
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

function formatValue(value: number, unit?: string): string {
  return unit ? `${value} ${unit}` : String(value)
}

function formatValueText({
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

const draftValueSchema = (min: number, max: number) =>
  v.pipe(
    v.string(),
    v.regex(/^\d+$/),
    v.transform(Number),
    v.minValue(min),
    v.maxValue(max)
  )

/**
 * Returns the integer value only when the whole draft is a valid number
 * within the slider bounds. The draft itself is never modified.
 * The accepted format and the bounds live in `draftValueSchema`.
 */
export function parseDraftValue(
  draft: string,
  min: number,
  max: number
): number | null {
  const parsed = v.safeParse(draftValueSchema(min, max), draft)

  return parsed.success ? parsed.output : null
}
