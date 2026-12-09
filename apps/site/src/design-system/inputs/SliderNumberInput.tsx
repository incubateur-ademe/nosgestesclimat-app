'use client'

import PencilIcon from '@/components/icons/PencilIcon'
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
    step = DEFAULT_STEP,
    unit,
    hint,
    editable = false,
  } = props

  const model = buildSliderNumberInputModel(props)
  const {
    isEditing,
    draft,
    error,
    inputRef,
    buttonRef,
    openEditor,
    handleDraftChange,
    handleKeyDown,
    commitOnBlur,
  } = useSliderNumberInputEditor({
    value: props.value,
    min,
    max,
    errorMessage: model.editor.errorMessage,
    onValueChange: props.onValueChange,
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
          'relative mb-6 flex flex-wrap items-center gap-x-3 gap-y-1',
          model.display.isLarge && 'gap-x-2'
        )}>
        {editable && isEditing ? (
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
                'border-primary-700 focus:ring-primary-700 -ml-0.5 border-2 bg-white px-1 py-0 text-left focus:ring-2 focus:ring-offset-2 focus:outline-hidden',
                valueBoxClassName
              )}
            />
            {unit ? (
              <span aria-hidden="true" className="ml-1.5 text-lg font-semibold">
                {unit}
              </span>
            ) : null}
            <span aria-hidden="true" className="ml-1 w-4 shrink-0" />
          </span>
        ) : editable ? (
          <button
            ref={buttonRef}
            type="button"
            onClick={openEditor}
            aria-label={model.editor.editLabel}
            aria-describedby={`${id}-keyboard-hint`}
            data-testid={`${id}-edit-button`}
            className={cn(
              'peer group inline-flex cursor-pointer items-center px-1 text-left',
              'focus-visible:ring-primary-700 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden',
              'hover:bg-primary-50',
              valueBoxClassName
            )}>
            <span>
              {model.display.value}
              {unit ? (
                <span className="ml-1 text-lg font-semibold">{unit}</span>
              ) : null}
            </span>
            <PencilIcon className="stroke-primary-700 ml-2 w-4 shrink-0 opacity-60 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
          </button>
        ) : (
          <p className={cn(valueBoxClassName, 'm-0 inline-flex items-center')}>
            <span>
              {model.display.value}
              {unit ? (
                <span className="ml-1 align-super text-lg font-semibold">
                  {unit}
                </span>
              ) : null}
            </span>
          </p>
        )}

        {editable ? (
          <span
            id={`${id}-keyboard-hint`}
            className="text-primary-700 pointer-events-none absolute top-full left-0 mt-1 text-sm whitespace-nowrap opacity-0 transition-opacity peer-focus-visible:opacity-100">
            {model.editor.keyboardHint}
          </span>
        ) : null}

        {hint ? (
          <span className="bg-primary-100 text-primary-700 rounded-md px-2 py-1 text-sm font-medium">
            {hint}
          </span>
        ) : null}
      </div>

      {editable && isEditing && error ? (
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
