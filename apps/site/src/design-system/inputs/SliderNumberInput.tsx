'use client'

import { Slider } from '../shadcn/slider'
import OverSliderMaxValueCard from './sliderNumberInput/OverSliderMaxValueCard'

const DEFAULT_STEP = 1

interface SliderNumberInputProps {
  id: string
  instructionLabel: string
  value: number | null
  onValueChange: (value: number | null) => void
  onValueCommit: (value: number) => void
  min: number
  /** Maximum value of the slider. */
  max: number
  /** Maximum value accepted by the exact value input. Defaults to `max`. */
  inputMax?: number
  step?: number
  unit?: string
  hint?: string
  minLabel?: string
  maxLabel?: string
  exactValueLabel: string
  exactValueMention?: string
  exactValueDescription: string
  exactValuePlaceholder?: string
  inputTestId?: string
  inputError?: string
}

export default function SliderNumberInput(props: SliderNumberInputProps) {
  const {
    id,
    instructionLabel,
    min,
    max,
    inputMax,
    step = DEFAULT_STEP,
    unit,
    hint,
  } = props

  const displayedValue = props.value ?? 0
  const exactInputMin = max + 1
  const exactInputMax = inputMax ?? max
  const inputTestId = props.inputTestId ?? `${id}-input`
  const instructionId = `${id}-instruction`
  const showExactValue = displayedValue >= max

  const errorMessage =
    props.inputError ?? formatDefaultError(exactInputMin, exactInputMax, unit)

  const minBoundLabel = formatBoundLabel({
    label: props.minLabel,
    bound: min,
    unit,
  })
  const maxBoundLabel = formatBoundLabel({
    label: props.maxLabel,
    bound: max,
    unit,
  })

  const valueDisplay = formatValue(displayedValue, unit)

  return (
    <div className="w-xl max-w-full">
      <p id={instructionId} className="mb-2 text-base font-medium">
        {instructionLabel}
      </p>

      <div className="relative mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          data-testid={`${id}-value`}
          className="text-3xl leading-none font-bold md:text-4xl">
          {valueDisplay}
        </span>

        {hint ? (
          <span className="bg-primary-100 text-primary-700 rounded-md px-2 py-1 text-sm font-medium">
            {hint}
          </span>
        ) : null}
      </div>

      <Slider
        value={[Math.min(props.value ?? min, max)]}
        min={min}
        max={max}
        step={step}
        onValueChange={(values) => props.onValueChange(values[0])}
        onValueCommit={(values) => props.onValueCommit(values[0])}
        thumbProps={{
          'aria-labelledby': 'question-label',
          'aria-describedby': instructionId,
          'aria-valuetext': [formatValue(displayedValue, unit), hint]
            .filter(Boolean)
            .join(', '),
          'data-testid': id,
        }}
      />

      <div className="text-primary-700 mt-2 flex justify-between text-sm md:text-base">
        <span>{minBoundLabel}</span>
        <span>{maxBoundLabel}</span>
      </div>

      <OverSliderMaxValueCard
        id={id}
        isVisible={showExactValue}
        value={displayedValue > max ? displayedValue : null}
        min={exactInputMin}
        inputMax={exactInputMax}
        unit={unit}
        label={props.exactValueLabel}
        mention={props.exactValueMention}
        description={props.exactValueDescription}
        placeholder={props.exactValuePlaceholder}
        inputTestId={inputTestId}
        errorMessage={errorMessage}
        onValueCommit={props.onValueCommit}
      />
    </div>
  )
}

function formatValue(value: number, unit?: string): string {
  return unit ? `${value} ${unit}` : String(value)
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
