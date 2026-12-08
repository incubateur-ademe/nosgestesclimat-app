'use client'

import type { ReactNode } from 'react'
import { useId } from 'react'

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/design-system/shadcn/combobox'
import { useClientTranslation } from '@/hooks/useClientTranslation'
import { cn } from '@/utils/cn'

import { defaultInputStyleClassNames } from './TextInput'
import {
  getAirportLabel,
  useAirportComboBox,
  type AirportOption,
} from './useAirportComboBox'

export type { AirportOption }

interface BaseProps {
  name?: string
  defaultValue?: AirportOption | null
  onChange?: (airport: AirportOption) => void
  placeholder?: string
  error?: string
  helperText?: string
  disabled?: boolean
  required?: boolean
  className?: string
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
}: AirportComboBoxProps) {
  const { t } = useClientTranslation()
  const id = useId()
  const inputId = `airport-combobox-${id}`
  const labelId = `airport-combobox-label-${id}`
  const helperTextId = `airport-combobox-helper-${id}`
  const errorId = `airport-combobox-error-${id}`
  const loadErrorId = `airport-combobox-load-error-${id}`

  const {
    status,
    isBusy,
    canSearch,
    inputValue,
    results,
    selectedAirport,
    open,
    handleOpenChange,
    handleInputValueChange,
    handleValueChange,
    handleInputBlur,
    retry,
  } = useAirportComboBox({ defaultValue, onChange })

  const describedBy =
    [
      helperText ? helperTextId : null,
      error ? errorId : null,
      status === 'error' ? loadErrorId : null,
    ]
      .filter(Boolean)
      .join(' ') || undefined

  const emptyMessage = (() => {
    if (status === 'error') return null

    if (isBusy) {
      return t('airportComboBox.searching', 'Recherche…')
    }

    if (!canSearch) {
      return t(
        'airportComboBox.hint',
        'Saisissez au moins 2 caractères pour rechercher un aéroport'
      )
    }

    return t('airportComboBox.noResults', 'Aucun aéroport trouvé')
  })()

  return (
    <div className={cn('flex w-full flex-col items-start', className)}>
      {label ? (
        <label
          id={labelId}
          htmlFor={inputId}
          className="max-120 mb-2 flex w-full text-left">
          <span className="w-full text-base font-bold text-slate-900">
            {label}
            {required ? (
              <span aria-hidden="true" className="text-pink-600">
                {' '}
                *
              </span>
            ) : null}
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
        open={open}
        onOpenChange={handleOpenChange}
        filter={null}
        itemToStringLabel={getAirportLabel}
        itemToStringValue={(airport) => airport.iata}
        isItemEqualToValue={(item, value) => item.iata === value.iata}
        name={name}
        disabled={disabled}
        required={required}>
        <ComboboxInput
          id={inputId}
          name={name}
          placeholder={
            placeholder ??
            t(
              'airportComboBox.placeholder',
              'Tapez une ville ou un code (ex. Paris, CDG)'
            )
          }
          showTrigger={false}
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
          className="w-(--anchor-width) max-w-(--anchor-width) min-w-0 rounded-md border border-slate-300 bg-white p-0 shadow-none ring-0">
          <ComboboxEmpty
            aria-live="polite"
            className="justify-start px-1 py-3 text-sm text-slate-700">
            {emptyMessage}
          </ComboboxEmpty>

          <ComboboxList className="p-2">
            {(airport: AirportOption) => (
              <ComboboxItem
                key={airport.iata}
                value={airport}
                showIndicator={false}
                className="data-highlighted:bg-primary-100 cursor-pointer rounded-md py-3 pr-4 pl-4 text-base">
                <span className="truncate">{getAirportLabel(airport)}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      {status === 'error' ? (
        <div
          id={loadErrorId}
          role="alert"
          className="mt-2 flex flex-wrap items-center gap-2 text-sm text-red-800">
          <span>
            {t(
              'airportComboBox.loadError',
              'Impossible de charger la liste des aéroports'
            )}
          </span>
          <button
            type="button"
            className="text-primary-700 font-medium underline"
            onClick={retry}>
            {t('airportComboBox.retry', 'Réessayer')}
          </button>
        </div>
      ) : null}

      {error ? (
        <span id={errorId} role="alert" className="mt-2 text-sm text-red-800">
          {error}
        </span>
      ) : null}
    </div>
  )
}
