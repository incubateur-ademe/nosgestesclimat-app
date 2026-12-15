'use client'

import { cn } from 'cn'
import { Slider } from '../shadcn/slider'
import { useSliderNumberInputEditor } from './sliderNumberInput/useSliderNumberInputEditor'

const DEFAULT_STEP = 1
const LARGE_VALUE_THRESHOLD = 100

export type SliderNumberInputSource = 'slider' | 'text'

interface SliderNumberInputProps {
  id: string
  instructionLabel: string
  value: number | null
  onValueChange: (value: number | null) => void
  onValueCommit: (value: number, source: SliderNumberInputSource) => void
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
  const isLarge = displayedValue > LARGE_VALUE_THRESHOLD
  const inputTestId = props.inputTestId ?? `${id}-input`
  const errorMessage =
    props.inputError ?? formatDefaultError(min, inputMax ?? max, unit)

  const {
    textInputValueDraft,
    error,
    inputRef,
    handleFocus,
    handleTextInputValueDraftChange,
    handleKeyDown,
    commitOnBlur,
  } = useSliderNumberInputEditor({
    value: props.value,
    min,
    inputMax: inputMax ?? max,
    errorMessage,
    onValueCommit: (nextValue) => props.onValueCommit(nextValue, 'text'),
  })

  const valueBoxClassName = cn(
    'h-12 rounded-md text-3xl leading-none font-bold md:text-4xl',
    isLarge ? 'w-36' : 'w-28'
  )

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

  return (
    <div className="w-xl max-w-full">
      <p id={`${id}-instruction`} className="mb-2 text-base font-medium">
        {instructionLabel}
      </p>

      <div
        className={cn(
          'relative mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1',
          isLarge && 'gap-x-2'
        )}>
        <span className="inline-flex items-baseline gap-x-1">
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            spellCheck={false}
            value={textInputValueDraft}
            onChange={handleTextInputValueDraftChange}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            onBlur={commitOnBlur}
            data-testid={inputTestId}
            aria-labelledby="question-label"
            aria-invalid={error ? true : undefined}
            aria-describedby={
              error
                ? `${id}-instruction ${id}-input-error`
                : `${id}-instruction`
            }
            className={cn(
              'focus:border-primary-700 border-primary-200 -ml-0.5 rounded-none! border-b-2 bg-white px-1 py-0 text-left transition-colors focus:outline-hidden',
              valueBoxClassName,
              error && 'border-red-700'
            )}
          />
          {unit ? (
            <span aria-hidden="true" className="ml-1.5 text-lg font-semibold">
              {unit}
            </span>
          ) : null}
        </span>

        {hint ? (
          <span className="bg-primary-100 text-primary-700 rounded-md px-2 py-1 text-sm font-medium">
            {hint}
          </span>
        ) : null}
      </div>

      {error ? (
        <div className="-mt-2 min-h-10">
          <p
            id={`${id}-input-error`}
            role="alert"
            className="text-sm text-red-700">
            {error}
          </p>
        </div>
      ) : null}

      <Slider
        value={[Math.min(props.value ?? min, max)]}
        min={min}
        max={max}
        step={step}
        onValueChange={(values) => props.onValueChange(values[0])}
        onValueCommit={(values) => props.onValueCommit(values[0], 'slider')}
        thumbProps={{
          'aria-labelledby': 'question-label',
          'aria-describedby': `${id}-instruction`,
          'aria-valuetext': [formatValue(displayedValue, unit), hint]
            .filter(Boolean)
            .join(', '),
          'data-testid': id,
        }}
      />

      <div className="text-primary-700 mt-2 flex justify-between text-sm md:text-base">
        <span>{minBoundLabel}</span>
        <span>
          {displayedValue > max ? `+${maxBoundLabel}` : maxBoundLabel}
        </span>
      </div>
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
