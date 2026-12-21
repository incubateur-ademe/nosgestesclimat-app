'use client'

import type { ReactNode, Ref } from 'react'

import type { Airport } from '@nosgestesclimat/core/features/airplane-travel/types/airport.type'

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/design-system/shadcn/combobox'
import { cn } from '@/utils/cn'

import { defaultInputStyleClassNames } from './TextInput'
import {
  getAirportLabel,
  getAirportOptionLabel,
  useAirportComboBox,
} from './airportComboBox/useAirportComboBox'

interface BaseProps {
  name?: string
  defaultValue?: Airport | null
  onChange?: (airport: Airport | null) => void
  placeholder?: string
  error?: string
  helperText?: string
  disabled?: boolean
  required?: boolean
  className?: string
  inputRef?: Ref<HTMLInputElement>
}

type AccessibleNameProps =
  | { label: ReactNode; 'aria-label'?: never }
  | { label?: never; 'aria-label': string }

export type AirportComboBoxProps = BaseProps & AccessibleNameProps

export default function AirportComboBox({
  name,
  defaultValue = null,
  onChange,
  label,
  'aria-label': ariaLabel,
  placeholder,
  error,
  helperText,
  disabled = false,
  required = false,
  className,
  inputRef,
}: AirportComboBoxProps) {
  const {
    loadError,
    isBusy,
    inputValue,
    results,
    selectedAirport,
    isOpen,
    handleOpenChange,
    handleInputValueChange,
    handleValueChange,
    handleInputBlur,
    inputId,
    labelId,
    helperTextId,
    errorId,
    loadErrorId,
    describedBy,
    emptyMessage,
    placeholderText,
    loadErrorMessage,
  } = useAirportComboBox({
    defaultValue,
    onChange,
    placeholder,
    helperText,
    error,
  })

  return (
    <div className={cn('flex w-full flex-col items-start', className)}>
      {label ? (
        <label
          id={labelId}
          htmlFor={inputId}
          className="mb-2 flex w-full max-w-120 text-left">
          <span className="w-full text-base font-bold text-slate-900">
            {label}
          </span>
        </label>
      ) : null}

      {helperText ? (
        <span
          id={helperTextId}
          className="sr-only -mt-1 mb-2 text-base text-slate-900">
          {helperText}
        </span>
      ) : null}

      <Combobox
        items={results}
        value={selectedAirport}
        onValueChange={handleValueChange}
        inputValue={inputValue}
        onInputValueChange={handleInputValueChange}
        open={isOpen}
        onOpenChange={handleOpenChange}
        filter={null}
        itemToStringLabel={getAirportLabel}
        itemToStringValue={(airport) => airport.iata}
        isItemEqualToValue={(item, value) => item.iata === value.iata}
        name={name}
        disabled={disabled}
        required={required}>
        <ComboboxInput
          inputRef={inputRef}
          id={inputId}
          placeholder={placeholderText}
          disabled={disabled}
          required={required}
          autoComplete="off"
          aria-label={ariaLabel}
          aria-labelledby={label ? labelId : undefined}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-busy={isBusy || undefined}
          onBlur={handleInputBlur}
          className={cn(
            'h-14 w-full max-w-120 shadow-none',
            defaultInputStyleClassNames,
            '[&_input]:h-full [&_input]:px-4 [&_input]:py-0 [&_input]:text-base',
            'focus-within:ring-primary-700! focus-within:ring-2! focus-within:ring-offset-3!',
            error ? 'border-red-200! bg-red-50! ring-2 ring-red-700!' : '',
            disabled ? 'cursor-not-allowed opacity-50' : ''
          )}
        />

        <ComboboxContent
          sideOffset={4}
          className={cn(
            'w-(--anchor-width) max-w-(--anchor-width) min-w-0 rounded-md border border-slate-300 bg-white p-0 shadow-none ring-0',
            !emptyMessage && results.length === 0 ? 'hidden' : ''
          )}>
          {emptyMessage ? (
            <ComboboxEmpty
              aria-live="polite"
              className="justify-start px-1 py-3 text-sm text-slate-700">
              {emptyMessage}
            </ComboboxEmpty>
          ) : null}

          <ComboboxList className="p-2">
            {(airport: Airport) => (
              <ComboboxItem
                key={airport.iata}
                value={airport}
                title={getAirportOptionLabel(airport)}
                className="data-highlighted:bg-primary-100 cursor-pointer rounded-md py-3 pr-4 pl-4 text-base">
                <span className="truncate">
                  {getAirportOptionLabel(airport)}
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      {loadError ? (
        <span
          id={loadErrorId}
          role="alert"
          className="mt-2 text-sm text-red-800">
          {loadErrorMessage}
        </span>
      ) : null}

      {error ? (
        <span id={errorId} role="alert" className="mt-2 text-sm text-red-800">
          {error}
        </span>
      ) : null}
    </div>
  )
}
