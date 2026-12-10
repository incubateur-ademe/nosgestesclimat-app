'use client'

import { cn } from 'cn'
import { Slider } from '../shadcn/slider'
import {
  buildSliderNumberInputModel,
  type SliderNumberInputProps,
} from './sliderNumberInput/sliderNumberInputModel'
import { useSliderNumberInputEditor } from './sliderNumberInput/useSliderNumberInputEditor'

const DEFAULT_STEP = 1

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

  const model = buildSliderNumberInputModel(props)
  const {
    draft,
    error,
    inputRef,
    handleFocus,
    handleDraftChange,
    handleKeyDown,
    commitOnBlur,
  } = useSliderNumberInputEditor({
    value: props.value,
    min,
    inputMax: inputMax ?? max,
    errorMessage: model.editor.errorMessage,
    onValueCommit: props.onValueCommit,
  })

  const valueBoxClassName = cn(
    'h-12 rounded-md text-3xl leading-none font-bold md:text-4xl',
    model.display.isLarge ? 'w-36' : 'w-28'
  )

  return (
    <div className="w-xl max-w-full">
      <p id={`${id}-instruction`} className="mb-2 text-base font-medium">
        {instructionLabel}
      </p>

      <div
        className={cn(
          'relative mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1',
          model.display.isLarge && 'gap-x-2'
        )}>
        <span className="inline-flex items-baseline gap-x-1">
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            spellCheck={false}
            value={draft}
            onChange={handleDraftChange}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            onBlur={commitOnBlur}
            data-testid={model.editor.inputTestId}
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
        value={model.slider.value}
        min={min}
        max={max}
        step={step}
        onValueChange={model.slider.onValueChange}
        onValueCommit={model.slider.onValueCommit}
        thumbProps={model.slider.thumbProps}
      />

      <div className="text-primary-700 mt-2 flex justify-between text-sm md:text-base">
        <span>{model.bounds.minLabel}</span>
        <span>{model.bounds.maxLabel}</span>
      </div>
    </div>
  )
}
