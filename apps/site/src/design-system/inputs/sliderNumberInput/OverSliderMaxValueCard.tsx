'use client'

import { cn } from 'cn'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useSliderNumberInputEditor } from './useSliderNumberInputEditor'

interface OverSliderMaxValueCardProps {
  id: string
  isVisible: boolean
  value: number | null
  min: number
  inputMax: number
  unit?: string
  label: string
  mention?: string
  description: string
  placeholder?: string
  inputTestId: string
  errorMessage: string
  onValueCommit: (value: number) => void
}

export default function OverSliderMaxValueCard({
  id,
  isVisible,
  value,
  min,
  inputMax,
  unit,
  label,
  mention,
  description,
  placeholder,
  inputTestId,
  errorMessage,
  onValueCommit,
}: OverSliderMaxValueCardProps) {
  const shouldReduceMotion = useReducedMotion() ?? false
  const inputId = `${id}-exact-value-input`
  const descriptionId = `${id}-exact-value-description`
  const unitId = `${id}-exact-value-unit`
  const errorId = `${id}-exact-value-error`

  const {
    textInputValueDraft,
    error,
    inputRef,
    handleFocus,
    handleTextInputValueDraftChange,
    handleKeyDown,
    commitOnBlur,
  } = useSliderNumberInputEditor({
    value,
    min,
    inputMax,
    errorMessage,
    onValueCommit,
  })

  const describedBy = [
    descriptionId,
    unit ? unitId : undefined,
    error ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <p role="status" aria-live="polite" className="sr-only">
        {isVisible ? `${label}. ${description}` : ''}
      </p>

      <AnimatePresence initial={false}>
        {isVisible ? (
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
              htmlFor={inputId}
              className="mb-2 flex items-baseline justify-between gap-4 text-base font-bold">
              <span>{label}</span>{' '}
              {mention ? (
                <span className="text-secondary-800">{mention}</span>
              ) : null}
            </label>

            <p id={descriptionId} className="mb-4 text-base">
              {description}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                spellCheck={false}
                placeholder={placeholder}
                value={textInputValueDraft}
                onChange={handleTextInputValueDraftChange}
                onFocus={handleFocus}
                onKeyDown={handleKeyDown}
                onBlur={commitOnBlur}
                data-testid={inputTestId}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                className={cn(
                  'focus:ring-primary-700 h-12 w-40 rounded-md border border-slate-500 bg-white px-4 text-center text-base transition-colors placeholder:text-slate-500 focus:ring-2 focus:ring-offset-3 focus:outline-hidden',
                  error && 'border-red-700! bg-red-50!'
                )}
              />
              {unit ? (
                <span id={unitId} className="text-base font-semibold">
                  {unit}
                </span>
              ) : null}
            </div>

            {error ? (
              <p
                id={errorId}
                role="alert"
                className="mt-2 text-sm text-red-800">
                {error}
              </p>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
