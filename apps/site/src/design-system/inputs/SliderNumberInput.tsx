'use client'

import { cn } from 'cn'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Slider } from '../shadcn/slider'
import { useSliderNumberInputEditor } from './sliderNumberInput/useSliderNumberInputEditor'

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
    exactValueLabel,
    exactValueMention,
    exactValueDescription,
    exactValuePlaceholder,
  } = props

  const shouldReduceMotion = useReducedMotion() ?? false
  const displayedValue = props.value ?? 0
  const exactInputMin = max + 1
  const exactInputMax = inputMax ?? max
  const inputTestId = props.inputTestId ?? `${id}-input`
  const exactInputId = `${id}-exact-value-input`
  const instructionId = `${id}-instruction`
  const exactDescriptionId = `${id}-exact-value-description`
  const exactUnitId = `${id}-exact-value-unit`
  const exactErrorId = `${id}-exact-value-error`
  const showExactValue = displayedValue >= max

  const errorMessage =
    props.inputError ?? formatDefaultError(exactInputMin, exactInputMax, unit)

  const {
    textInputValueDraft,
    error,
    inputRef,
    handleFocus,
    handleTextInputValueDraftChange,
    handleKeyDown,
    commitOnBlur,
  } = useSliderNumberInputEditor({
    value: displayedValue > max ? displayedValue : null,
    min: exactInputMin,
    inputMax: exactInputMax,
    errorMessage,
    onValueCommit: props.onValueCommit,
  })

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

  const exactDescribedBy = [
    exactDescriptionId,
    unit ? exactUnitId : undefined,
    error ? exactErrorId : undefined,
  ]
    .filter(Boolean)
    .join(' ')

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

      <p role="status" aria-live="polite" className="sr-only">
        {showExactValue ? `${exactValueLabel}. ${exactValueDescription}` : ''}
      </p>

      <AnimatePresence initial={false}>
        {showExactValue ? (
          <motion.div
            key="exact-value"
            data-testid={`${id}-exact-value`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, y: -8 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: 'easeOut' }
            }
            className="bg-primary-100 mt-6 rounded-xl p-4 md:p-6">
            <label
              htmlFor={exactInputId}
              className="mb-2 flex items-baseline justify-between gap-4 text-base font-bold">
              <span>{exactValueLabel}</span>{' '}
              {exactValueMention ? (
                <span className="text-secondary-800">{exactValueMention}</span>
              ) : null}
            </label>

            <p id={exactDescriptionId} className="mb-4 text-base">
              {exactValueDescription}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <input
                ref={inputRef}
                id={exactInputId}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                spellCheck={false}
                placeholder={exactValuePlaceholder}
                value={textInputValueDraft}
                onChange={handleTextInputValueDraftChange}
                onFocus={handleFocus}
                onKeyDown={handleKeyDown}
                onBlur={commitOnBlur}
                data-testid={inputTestId}
                aria-invalid={error ? true : undefined}
                aria-describedby={exactDescribedBy}
                className={cn(
                  'focus:ring-primary-700 h-12 w-40 rounded-md border border-slate-500 bg-white px-4 text-center text-base transition-colors placeholder:text-slate-500 focus:ring-2 focus:ring-offset-3 focus:outline-hidden',
                  error && 'border-red-700! bg-red-50!'
                )}
              />
              {unit ? (
                <span id={exactUnitId} className="text-base font-semibold">
                  {unit}
                </span>
              ) : null}
            </div>

            {error ? (
              <p
                id={exactErrorId}
                role="alert"
                className="mt-2 text-sm text-red-800">
                {error}
              </p>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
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
